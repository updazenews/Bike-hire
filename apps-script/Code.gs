/**
 * Updaze Mobility private Drive upload and email notification endpoint.
 * Deploy as a web app that executes as the managed Workspace account.
 */
const UPLOAD_TYPES = new Set(['identity', 'passport', 'licence', 'address', 'kinIdentity', 'kinAddress', 'registration', 'insurance', 'proof_of_ownership', 'purchase_invoice', 'roadworthy', 'inspection', 'other', 'other_vehicle', 'company_registration', 'tax_clearance', 'vat_certificate', 'lease', 'policy', 'board_minutes', 'other_company']);
const MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_BYTES = 10 * 1024 * 1024;

function doGet() {
  return HtmlService.createHtmlOutput('Updaze secure document endpoint');
}

function doPost(event) {
  const requestId = String(event && event.parameter && event.parameter.requestId || '');
  try {
    if (!/^[a-f0-9-]{36}$/i.test(requestId)) throw new Error('Invalid request.');
    const params = event.parameter || {};
    if (params.action === 'invoice_pdf') return handleInvoicePdf(params, requestId);
    if (params.action === 'email_notification') return handleEmailNotification(params, requestId);
    const token = String(params.idToken || '');
    const ownerUid = String(params.ownerUid || '');
    const ownerType = String(params.ownerType || 'rider');
    const rentalId = String(params.rentalId || '');
    const documentType = String(params.documentType || '');
    const mimeType = String(params.mimeType || '');
    const base64 = String(params.fileBase64 || '');
    if (!token || (ownerType === 'company' ? ownerUid !== 'company' : !/^[A-Za-z0-9_-]{20,128}$/.test(ownerUid))) throw new Error('Invalid request.');
    if (!UPLOAD_TYPES.has(documentType) || !MIME_TYPES.has(mimeType)) throw new Error('Unsupported document type.');
    if (!base64 || base64.length > Math.ceil(MAX_BYTES * 4 / 3) + 8) throw new Error('File exceeds 10 MB.');

    console.log(`Drive upload ${requestId}: validating Firebase token.`);
    const actor = verifyFirebaseToken(token);
    console.log(`Drive upload ${requestId}: checking profile access.`);
    authorizeUpload(actor.uid, ownerUid, ownerType, rentalId);
    enforceRateLimit(actor.uid);

    const bytes = Utilities.base64Decode(base64);
    if (bytes.length === 0 || bytes.length > MAX_BYTES) throw new Error('File exceeds 10 MB.');
    const ext = mimeType === 'application/pdf' ? 'pdf' : mimeType === 'image/jpeg' ? 'jpg' : 'png';
    const safeName = `${documentType}-${new Date().toISOString().replace(/[:.]/g, '-')}.${ext}`;
    const blob = Utilities.newBlob(bytes, mimeType, safeName);
    const rootId = getRequiredProperty('DRIVE_FOLDER_ID');
    const root = DriveApp.getFolderById(rootId);
    const folderName = ['motorcycle', 'inspection'].includes(ownerType) ? `bike-${ownerUid}` : ownerType === 'company' ? 'company' : ownerUid;
    const folders = root.getFoldersByName(folderName);
    const ownerFolder = folders.hasNext() ? folders.next() : root.createFolder(folderName);
    const destination = ownerType === 'inspection' ? getOrCreateFolder(ownerFolder, 'weekly-inspections') : ownerFolder;
    const file = destination.createFile(blob);
    console.log(`Drive upload ${requestId}: file created.`);
    file.setDescription(`Updaze Mobility ${ownerType} document: ${documentType}`);

    return response({ requestId, ok: true, driveFileId: file.getId(), driveUrl: 'https://drive.google.com/uc?export=download&id=' + file.getId(), name: safeName, contentType: mimeType, size: bytes.length });
  } catch (error) {
    console.error(error);
    return response({ requestId, ok: false, error: error instanceof Error ? error.message : 'Upload failed.' });
  }
}

function verifyFirebaseToken(idToken) {
  const apiKey = getRequiredProperty('FIREBASE_API_KEY');
  const result = UrlFetchApp.fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken }), muteHttpExceptions: true,
  });
  if (result.getResponseCode() !== 200) throw new Error('Sign in again before uploading.');
  const body = JSON.parse(result.getContentText());
  const user = body.users && body.users[0];
  if (!user || user.disabled) throw new Error('This account cannot upload documents.');
  return { uid: String(user.localId), email: String(user.email || '').toLowerCase() };
}

function handleEmailNotification(params, requestId) {
  try {
    const actor = verifyFirebaseToken(String(params.idToken || ''));
    const eventType = String(params.eventType || '');
    const entityId = String(params.entityId || '');
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(entityId)) throw new Error('Invalid notification reference.');
    const result = sendAuthorizedNotification(actor.uid, eventType, entityId);
    return response({ requestId, ok: true, eventType }, 'updaze-email-notification');
  } catch (error) {
    console.error(error);
    return response({ requestId, ok: false, error: error instanceof Error ? error.message : 'Email notification failed.' }, 'updaze-email-notification');
  }
}

function sendAuthorizedNotification(actorUid, eventType, entityId) {
  const profile = readFirestoreDocument('profiles', actorUid);
  if (!profile) throw new Error('A signed-in workspace profile is required.');
  const actorRole = fieldString(profile, 'role');
  const partnerEmail = getRequiredProperty('NOTIFICATION_EMAIL');
  const appUrl = (PropertiesService.getScriptProperties().getProperty('APP_BASE_URL') || 'https://fleet.updaze.co.za').replace(/\/$/, '');
  const sender = getRequiredProperty('SENDER_EMAIL').toLowerCase();
  const replyTo = 'info@updaze.co.za';
  const aliases = GmailApp.getAliases().map(address => address.toLowerCase());
  if (!aliases.includes(sender)) throw new Error('Configure the sender address as a Gmail “Send mail as” alias for the Apps Script account.');
  const cache = CacheService.getScriptCache();
  let recipients;
  let subject;
  let body;
  let cacheVersion = '';

  if (eventType === 'application_submitted') {
    if (actorRole !== 'rider' || entityId !== actorUid) throw new Error('You cannot send this application notification.');
    const rider = readFirestoreDocument('riders', actorUid);
    if (!rider || fieldString(rider, 'userId') !== actorUid || fieldString(rider, 'status') !== 'application_pending') throw new Error('Application is not awaiting review.');
    const riderName = fieldString(rider, 'fullName') || 'Rider';
    const riderEmail = fieldString(rider, 'email');
    if (!riderEmail) throw new Error('Rider email is missing.');
    recipients = [
      { to: riderEmail, subject: 'We received your Updaze Mobility application', body: `Hi ${riderName},\n\nWe have received your rider application and documents. Our team will review them and contact you with an update.\n\nRegards,\nUpdaze Mobility Team` },
      { to: partnerEmail, subject: 'New rider application submitted', body: `${riderName} (${riderEmail}) submitted a rider application.\n\nReview applications in the Updaze Mobility portal: ${appUrl}` },
    ];
  } else if (eventType.startsWith('rental_agreement_') || eventType === 'rental_collection_scheduled') {
    const rental = readFirestoreDocument('rentals', entityId);
    if (!rental) throw new Error('Rental agreement not found.');
    const riderUid = fieldString(rental, 'riderUid');
    const reference = fieldString(rental, 'agreementReference') || entityId;
    const riderId = fieldString(rental, 'riderId');
    const rider = readFirestoreDocument('riders', riderId);
    if (!rider) throw new Error('Rider profile not found.');
    const riderName = fieldString(rider, 'fullName') || 'Rider';
    const riderEmail = fieldString(rider, 'email');
    if (!riderEmail) throw new Error('Rider email is missing.');

    if (eventType === 'rental_collection_scheduled') {
      if (!['partner_admin', 'super_admin'].includes(actorRole)) throw new Error('Only an administrator can schedule a collection appointment.');
      if (fieldString(rental, 'status') !== 'active' || fieldString(rental, 'agreementStatus') !== 'accepted') throw new Error('The rider must accept the rental agreement first.');
      const appointmentAt = fieldTimestamp(rental, 'collectionAppointmentAt');
      const location = fieldString(rental, 'collectionLocation');
      if (!appointmentAt || !location) throw new Error('Collection appointment details are incomplete.');
      const changedAt = fieldTimestamp(rental, 'collectionAppointmentUpdatedAt');
      cacheVersion = changedAt ? `:${changedAt.getTime()}` : '';
      const when = Utilities.formatDate(appointmentAt, 'Africa/Johannesburg', 'EEEE, d MMMM yyyy') + ' at ' + Utilities.formatDate(appointmentAt, 'Africa/Johannesburg', 'HH:mm');
      const instructions = fieldString(rental, 'collectionInstructions');
      const body = `Hi ${riderName},\n\nYour motorcycle collection appointment has been scheduled.\n\nAgreement: ${reference}\nMotorcycle: ${fieldString(rental, 'motorcycleLabelSnapshot') || 'Your assigned motorcycle'}\nDate and time: ${when} (South Africa time)\nCollection location: ${location}${instructions ? `\nNotes: ${instructions}` : ''}\n\nView your rental details in the rider portal:\n${appUrl}\n\nRegards,\nUpdaze Mobility Team`;
      recipients = [{ to: riderEmail, subject: `Motorcycle collection appointment · ${reference}`, body }];
    } else if (eventType === 'rental_agreement_created') {
      if (!['partner_admin', 'super_admin'].includes(actorRole)) throw new Error('Only an administrator can send a new agreement notification.');
      if (fieldString(rental, 'status') !== 'pending_acceptance' || fieldString(rental, 'agreementStatus') !== 'pending') throw new Error('This agreement is not awaiting rider acceptance.');
      recipients = [{ to: riderEmail, subject: `Rental agreement ${reference} is ready`, body: `Hi ${riderName},\n\nYour Updaze Mobility rental agreement ${reference} is ready for review. Sign in to the rider portal to read and accept or decline it:\n${appUrl}\n\nThe rental will become active after you accept the agreement in the portal.\n\nRegards,\nUpdaze Mobility Team` }];
    } else {
      const accepted = eventType === 'rental_agreement_accepted';
      if (!accepted && eventType !== 'rental_agreement_declined') throw new Error('Unsupported notification event.');
      if (actorRole !== 'rider' || riderUid !== actorUid) throw new Error('You cannot send a response notification for this rider.');
      const expectedStatus = accepted ? 'accepted' : 'declined';
      const expectedRentalStatus = accepted ? 'active' : 'cancelled';
      const recordedActor = accepted ? fieldString(rental, 'acceptedByUid') : fieldString(rental, 'declinedByUid');
      if (fieldString(rental, 'agreementStatus') !== expectedStatus || fieldString(rental, 'status') !== expectedRentalStatus || recordedActor !== actorUid) throw new Error('The rider response is not recorded on this agreement.');
      const action = accepted ? 'accepted' : 'declined';
      recipients = [{ to: partnerEmail, subject: `Rental agreement ${reference} ${action}`, body: `${riderName} ${action} rental agreement ${reference}.\n\nReview the rental in the Updaze Mobility portal: ${appUrl}` }];
    }
  } else {
    throw new Error('Unsupported notification event.');
  }

  const cacheKey = `mail:${eventType}:${entityId}${cacheVersion}`;
  if (cache.get(cacheKey)) return { alreadySent: true };
  recipients.forEach(message => GmailApp.sendEmail(message.to, message.subject, message.body, {
    from: sender,
    name: 'Updaze Mobility Team',
    replyTo,
    htmlBody: brandedEmailHtml(message.body, appUrl),
  }));
  cache.put(cacheKey, new Date().toISOString(), 21600);
  return { sent: true };
}

function fieldTimestamp(fields, name) {
  const value = fields && fields[name] && fields[name].timestampValue;
  return value ? new Date(value) : null;
}

function brandedEmailHtml(plainBody, appUrl) {
  const logoUrl = `${appUrl}/brand/updaze-primary-logo.png`;
  const escapedAppUrl = escapeHtml(appUrl);
  const linkedBody = escapeHtml(plainBody)
    .split(escapedAppUrl).join(`<a href="${escapedAppUrl}" style="color:#087F78;font-weight:700">Open Updaze Mobility</a>`)
    .replace(/\n/g, '<br>');
  return `<div style="margin:0;padding:28px 12px;background:#F5F7F6;font-family:Arial,Helvetica,sans-serif;color:#263238">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:620px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE3E3;border-radius:12px;overflow:hidden">
      <tr><td style="padding:22px 28px;background:#142B3B;border-bottom:5px solid #12B8A6;text-align:left">
        <img src="${escapeHtml(logoUrl)}" alt="Updaze Mobility — Rent, Ride, Deliver" width="230" style="display:block;width:230px;max-width:100%;height:auto;border:0">
      </td></tr>
      <tr><td style="padding:30px 28px;font-size:15px;line-height:1.7">${linkedBody}</td></tr>
      <tr><td style="padding:17px 28px;background:#F5F7F6;border-top:1px solid #DCE3E3;color:#142B3B;font-size:12px;line-height:1.6">
        <strong style="letter-spacing:1px">UPDAZE MOBILITY</strong><br>
        <span style="color:#087F78">Your Ride. Our Mobility.</span>
        <span style="color:#F5A623"> &nbsp;•&nbsp; </span>
        <a href="mailto:info@updaze.co.za" style="color:#142B3B">info@updaze.co.za</a>
      </td></tr>
    </table>
  </div>`;
}

function fieldString(fields, name) {
  const value = fields && fields[name];
  return value && typeof value.stringValue === 'string' ? value.stringValue : '';
}

function authorizeUpload(actorUid, ownerUid, ownerType, rentalId) {
  const actor = readFirestoreDocument('profiles', actorUid);
  if (!actor) throw new Error('A rider profile is required before uploading.');
  const role = actor.role && actor.role.stringValue;
  if (ownerType === 'company') {
    const values = actor.permissions && actor.permissions.arrayValue && actor.permissions.arrayValue.values || [];
    const permissions = values.map(value => value.stringValue || '');
    if (role !== 'super_admin' && !(role === 'staff' && permissions.includes('companyDocs.write'))) throw new Error('Only an authorised company document administrator can upload company documents.');
    return;
  }
  if (ownerType === 'motorcycle') {
    if (role !== 'partner_admin' && role !== 'super_admin') throw new Error('Only a partner administrator can upload motorcycle documents.');
    if (!readFirestoreDocument('motorcycles', ownerUid)) throw new Error('Motorcycle record not found.');
    return;
  }
  if (ownerType === 'inspection') {
    if (role !== 'rider' || !/^[A-Za-z0-9_-]{1,128}$/.test(rentalId)) throw new Error('Only the assigned rider can upload inspection photos.');
    const rental = readFirestoreDocument('rentals', rentalId);
    if (!rental || fieldString(rental, 'riderUid') !== actorUid || fieldString(rental, 'motorcycleId') !== ownerUid || fieldString(rental, 'status') !== 'active' || fieldString(rental, 'agreementStatus') !== 'accepted') throw new Error('This motorcycle is not assigned to your active rental.');
    return;
  }
  if (ownerType !== 'rider') throw new Error('Invalid document owner type.');
  if (role === 'rider' && actorUid === ownerUid) return;
  if (role !== 'partner_admin') throw new Error('You are not allowed to upload this document.');
  const rider = readFirestoreDocument('riders', ownerUid);
  if (!rider) throw new Error('Rider profile not found.');
}

function getOrCreateFolder(parent, name) {
  const existing = parent.getFoldersByName(name);
  return existing.hasNext() ? existing.next() : parent.createFolder(name);
}

function readFirestoreDocument(collection, id) {
  const projectId = getRequiredProperty('FIREBASE_PROJECT_ID');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${collection}/${encodeURIComponent(id)}`;
  const result = UrlFetchApp.fetch(url, { headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` }, muteHttpExceptions: true });
  if (result.getResponseCode() === 404) return null;
  if (result.getResponseCode() !== 200) {
    console.error(`Firestore profile read returned HTTP ${result.getResponseCode()}: ${result.getContentText().slice(0, 500)}`);
    throw new Error(`Could not verify application access (HTTP ${result.getResponseCode()}). Check Apps Script authorization, Firestore IAM, and the project ID.`);
  }
  return JSON.parse(result.getContentText()).fields || {};
}

function enforceRateLimit(uid) {
  const cache = CacheService.getScriptCache();
  const key = `drive-upload:${uid}`;
  const count = Number(cache.get(key) || '0');
  if (count >= 30) throw new Error('Upload limit reached. Try again later.');
  cache.put(key, String(count + 1), 3600);
}

function getRequiredProperty(name) {
  const value = PropertiesService.getScriptProperties().getProperty(name);
  if (!value) throw new Error(`Apps Script property ${name} is missing.`);
  return value;
}

/** Run once from the Apps Script editor after adding Gmail scopes to the manifest. */
function authorizeGmailAliasAccess() {
  const sender = getRequiredProperty('SENDER_EMAIL').toLowerCase();
  const aliases = GmailApp.getAliases().map(address => address.toLowerCase());
  if (!aliases.includes(sender)) throw new Error(`Configure and verify ${sender} under Gmail Settings > Accounts > Send mail as.`);
  console.log(`Gmail alias access authorized for ${sender}.`);
}

/** Run once from the editor to install the recurring Sunday reminder jobs. */
function installSundayMileageTriggers() {
  const managedHandlers = new Set(['runSundayMileageReminder', 'runSundayMileageMissedAlerts']);
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (managedHandlers.has(trigger.getHandlerFunction())) ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('runSundayMileageReminder').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(9).inTimezone('Africa/Johannesburg').create();
  ScriptApp.newTrigger('runSundayMileageMissedAlerts').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(19).inTimezone('Africa/Johannesburg').create();
  console.log('Sunday motorcycle mileage reminder (09:00) and missed deadline (19:00) triggers installed for Africa/Johannesburg.');
}

function runSundayMileageReminder() {
  const now = new Date();
  if (Utilities.formatDate(now, 'Africa/Johannesburg', 'u') !== '7') return;
  const weekEnding = Utilities.formatDate(now, 'Africa/Johannesburg', 'yyyy-MM-dd');
  const appUrl = appBaseUrl();
  const rentals = listFirestoreCollection('rentals').filter(rental => fieldString(rental.fields, 'status') === 'active' && fieldString(rental.fields, 'agreementStatus') === 'accepted');
  rentals.forEach(rental => {
    const rentalId = rental.id;
    const riderUid = fieldString(rental.fields, 'riderUid');
    const rider = readFirestoreDocument('riders', fieldString(rental.fields, 'riderId'));
    const riderEmail = rider && fieldString(rider, 'email');
    if (!riderEmail || !riderUid || readFirestoreDocument('weeklyInspections', `${rentalId}_${weekEnding}`)) return;
    const cache = CacheService.getScriptCache();
    const cacheKey = `mileage:reminder:${rentalId}:${weekEnding}`;
    if (cache.get(cacheKey)) return;
    const motorcycle = readFirestoreDocument('motorcycles', fieldString(rental.fields, 'motorcycleId'));
    const bikeLabel = motorcycleLabelFromFields(motorcycle);
    const body = `Hi ${fieldString(rider, 'fullName') || 'Rider'},\n\nPlease submit this week's motorcycle odometer reading and inspection photos before Sunday at 18:00 South Africa time.\n\nMotorcycle: ${bikeLabel}\nDeadline: Sunday, ${weekEnding}, 18:00\n\nOpen the rider portal, select your motorcycle, and enter the odometer reading with current inspection photos:\n${appUrl}\n\nRegards,\nUpdaze Mobility Team`;
    sendSystemEmail(riderEmail, `Sunday motorcycle check-in due · ${weekEnding}`, body, appUrl);
    cache.put(cacheKey, 'sent', 21600);
  });
}

function runSundayMileageMissedAlerts() {
  const now = new Date();
  if (Utilities.formatDate(now, 'Africa/Johannesburg', 'u') !== '7' || Utilities.formatDate(now, 'Africa/Johannesburg', 'HHmm') < '1800') return;
  const weekEnding = Utilities.formatDate(now, 'Africa/Johannesburg', 'yyyy-MM-dd');
  const appUrl = appBaseUrl();
  const partnerEmail = getRequiredProperty('NOTIFICATION_EMAIL');
  const rentals = listFirestoreCollection('rentals').filter(rental => fieldString(rental.fields, 'status') === 'active' && fieldString(rental.fields, 'agreementStatus') === 'accepted');
  rentals.forEach(rental => {
    const rentalId = rental.id;
    const riderUid = fieldString(rental.fields, 'riderUid');
    const inspectionId = `${rentalId}_${weekEnding}`;
    if (!riderUid || readFirestoreDocument('weeklyInspections', inspectionId)) return;
    const cache = CacheService.getScriptCache();
    const cacheKey = `mileage:missed:${rentalId}:${weekEnding}`;
    if (cache.get(cacheKey)) return;
    const rider = readFirestoreDocument('riders', fieldString(rental.fields, 'riderId'));
    const riderEmail = rider && fieldString(rider, 'email');
    if (!riderEmail) return;
    const motorcycle = readFirestoreDocument('motorcycles', fieldString(rental.fields, 'motorcycleId'));
    const bikeLabel = motorcycleLabelFromFields(motorcycle);
    const riderName = fieldString(rider, 'fullName') || 'Rider';
    const body = `The weekly motorcycle check-in for ${bikeLabel} was not received by Sunday at 18:00 South Africa time (${weekEnding}).\n\nRider: ${riderName}\nRental reference: ${fieldString(rental.fields, 'agreementReference') || rentalId}\n\nReview the rider portal and follow up:\n${appUrl}`;
    sendSystemEmail(riderEmail, `Missed motorcycle check-in · ${weekEnding}`, `Hi ${riderName},\n\n${body}\n\nPlease contact Updaze Mobility if you had a problem submitting the odometer reading or inspection photos.`, appUrl);
    sendSystemEmail(partnerEmail, `Rider missed motorcycle check-in · ${weekEnding}`, body, appUrl);
    cache.put(cacheKey, 'sent', 21600);
  });
}

function sendSystemEmail(to, subject, body, appUrl) {
  const sender = getRequiredProperty('SENDER_EMAIL').toLowerCase();
  const aliases = GmailApp.getAliases().map(address => address.toLowerCase());
  if (!aliases.includes(sender)) throw new Error(`Configure and verify ${sender} as a Gmail send-as alias.`);
  GmailApp.sendEmail(to, subject, body, { from: sender, name: 'Updaze Mobility Team', replyTo: 'info@updaze.co.za', htmlBody: brandedEmailHtml(body, appUrl) });
}

function appBaseUrl() {
  return (PropertiesService.getScriptProperties().getProperty('APP_BASE_URL') || 'https://fleet.updaze.co.za').replace(/\/$/, '');
}

function listFirestoreCollection(collectionName) {
  const projectId = getRequiredProperty('FIREBASE_PROJECT_ID');
  const documents = [];
  let pageToken = '';
  do {
    const tokenPart = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${collectionName}?pageSize=1000${tokenPart}`;
    const result = UrlFetchApp.fetch(url, { headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` }, muteHttpExceptions: true });
    if (result.getResponseCode() !== 200) throw new Error(`Could not read ${collectionName} for Sunday inspection notifications (HTTP ${result.getResponseCode()}).`);
    const payload = JSON.parse(result.getContentText());
    (payload.documents || []).forEach(document => documents.push({ id: document.name.split('/').pop(), fields: document.fields || {} }));
    pageToken = payload.nextPageToken || '';
  } while (pageToken);
  return documents;
}

function motorcycleLabelFromFields(fields) {
  if (!fields) return 'Assigned motorcycle';
  const registration = fieldString(fields, 'registrationNumber') || fieldString(fields, 'fleetCode');
  return [registration, fieldString(fields, 'make'), fieldString(fields, 'model')].filter(Boolean).join(' · ') || 'Assigned motorcycle';
}

function response(data, messageType) {
  const type = messageType || 'updaze-drive-upload';
  const safe = JSON.stringify({ type, ...data });
  return HtmlService.createHtmlOutput(`<script>window.top.postMessage(${safe}, '*');</script>`)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function handleInvoicePdf(params, requestId) {
  try {
    const actor = verifyFirebaseToken(String(params.idToken || ''));
    const invoiceId = String(params.invoiceId || '');
    if (!/^[A-Za-z0-9_-]{1,180}$/.test(invoiceId)) throw new Error('Invalid invoice reference.');
    const profile = readFirestoreDocument('profiles', actor.uid);
    const invoice = readFirestoreDocument('invoices', invoiceId);
    if (!profile || !invoice) throw new Error('Invoice or workspace profile not found.');
    const actorRole = fieldString(profile, 'role');
    const riderUid = fieldString(invoice, 'riderUid');
    if (actorRole !== 'partner_admin' && !(actorRole === 'rider' && riderUid === actor.uid)) throw new Error('You are not allowed to generate this invoice PDF.');
    const invoiceNumber = fieldString(invoice, 'invoiceNumber');
    if (!/^[A-Z0-9-]{8,64}$/.test(invoiceNumber)) throw new Error('Invoice number is invalid.');

    const amount = fieldNumber(invoice, 'amount');
    if (!(amount > 0)) throw new Error('Invoice amount is invalid.');
    const root = DriveApp.getFolderById(getRequiredProperty('DRIVE_FOLDER_ID'));
    const folders = root.getFoldersByName('invoices');
    const folder = folders.hasNext() ? folders.next() : root.createFolder('invoices');
    const fileName = `${invoiceNumber}.pdf`;
    const existing = folder.getFilesByName(fileName);
    const invoicePaid = fieldString(invoice, 'status') === 'paid';
    if (existing.hasNext()) {
      const saved = existing.next();
      if (!invoicePaid) {
        if (actorRole === 'rider' && actor.email) saved.addViewer(actor.email);
        return response({ requestId, ok: true, invoiceNumber, driveFileId: saved.getId(), driveUrl: 'https://drive.google.com/uc?export=download&id=' + saved.getId(), name: fileName }, 'updaze-invoice-pdf');
      }
      saved.setTrashed(true);
    }

    const dueDate = fieldString(invoice, 'dueDate');
    const arrangementUntil = fieldString(invoice, 'arrangementUntil');
    const dueAt = new Date(`${dueDate}T20:00:00+02:00`);
    if (!dueDate || Number.isNaN(dueAt.getTime())) throw new Error('Invoice due date is invalid.');
    const arrangementAt = arrangementUntil ? new Date(`${arrangementUntil}T20:00:00+02:00`) : null;
    const effectiveDeadline = arrangementAt && arrangementAt > dueAt ? arrangementAt : dueAt;
    const lateDays = Date.now() > effectiveDeadline.getTime() ? Math.ceil((Date.now() - effectiveDeadline.getTime()) / 86400000) : 0;
    const lateFee = fieldNumber(invoice, 'lateFeePerDay') * lateDays;
    const paidLateFee = invoicePaid ? Math.max(0, fieldNumber(invoice, 'paidAmount') - amount) : 0;
    const shownLateFee = invoicePaid ? paidLateFee : lateFee;
    const html = `<html><head><meta charset="utf-8"><style>
      @page{size:A4;margin:18mm}body{font:11pt Arial,sans-serif;color:#263238;margin:0}
      header{display:flex;justify-content:space-between;align-items:center;border-bottom:5px solid #12B8A6;padding:0 0 16px}
      .brand{font-size:20pt;font-weight:800;color:#142B3B;letter-spacing:1px}.brand small{display:block;color:#12B8A6;font-size:9pt;letter-spacing:5px;margin-top:4px}
      .tag{font-size:9pt;letter-spacing:2px;color:#142B3B}.tag b{color:#F5A623}
      h1{font-size:23pt;color:#142B3B;margin:30px 0 8px}.number{font-size:11pt;color:#0D8278;font-weight:bold}
      .meta{display:flex;gap:28px;margin:25px 0}.card{background:#F5F7F6;border-left:4px solid #12B8A6;padding:14px 17px;margin:16px 0}
      .card b,.meta b{display:block;color:#142B3B;margin-bottom:5px}.label{color:#68767B;font-size:9pt}
      table{width:100%;border-collapse:collapse;margin-top:22px}th{background:#142B3B;color:#fff;text-align:left;padding:11px}td{padding:12px 11px;border-bottom:1px solid #DCE3E3}
      .amount{text-align:right;white-space:nowrap}.total{font-size:17pt;color:#142B3B;font-weight:bold;text-align:right;padding:17px 11px}
      .late{color:#B14B36}.notice{margin-top:26px;padding:15px;background:#FFF7E8;border-left:4px solid #F5A623;line-height:1.55}
      footer{position:fixed;bottom:0;left:0;right:0;border-top:1px solid #DCE3E3;padding-top:10px;color:#68767B;font-size:8pt}
      </style></head><body><header><div class="brand">UPDAZE<small>MOBILITY</small></div><div class="tag">RENT <b>•</b> RIDE <b>•</b> DELIVER</div></header>
      <h1>INVOICE</h1><div class="number">${escapeHtml(invoiceNumber)}</div>
      <div class="meta"><div><span class="label">INVOICE DATE</span><b>${escapeHtml(fieldString(invoice, 'issueDate'))}</b></div><div><span class="label">DUE DATE</span><b>${escapeHtml(dueDate)} at 20:00 (South Africa time)</b></div><div><span class="label">STATUS</span><b>${invoicePaid ? 'PAID' : lateDays ? 'OVERDUE' : 'DUE'}</b></div></div>
      <div class="card"><span class="label">BILL TO</span><b>${escapeHtml(fieldString(invoice, 'riderName') || actor.email || 'Rider')}</b></div>
      <table><thead><tr><th>Description</th><th class="amount">Amount (ZAR)</th></tr></thead><tbody><tr><td>${escapeHtml(fieldString(invoice, 'description'))}</td><td class="amount">R ${amount.toFixed(2)}</td></tr>${shownLateFee ? `<tr><td class="late">Late fee${invoicePaid ? '' : ` (${lateDays} day${lateDays === 1 ? '' : 's'} × R50)`}</td><td class="amount late">R ${shownLateFee.toFixed(2)}</td></tr>` : ''}</tbody></table>
      <div class="total">TOTAL ${invoicePaid ? 'PAID' : 'DUE'}: R ${(invoicePaid ? fieldNumber(invoice, 'paidAmount') : amount + lateFee).toFixed(2)}</div>
      <div class="notice">Payment is due by Wednesday at 20:00 South African time. A late fee of R50 per started day applies after the due time unless a payment arrangement has been recorded by Updaze Mobility.${arrangementUntil ? ` Current arrangement through ${escapeHtml(arrangementUntil)}.` : ''}${invoicePaid ? ' This invoice has been marked paid by Updaze Mobility.' : ''}</div>
      <footer>UPDAZE MOBILITY · Your Ride. Our Mobility. · info@updaze.co.za</footer></body></html>`;
    const blob = HtmlService.createHtmlOutput(html).getBlob().getAs(MimeType.PDF).setName(fileName);
    const file = folder.createFile(blob);
    file.setDescription(`Updaze Mobility invoice ${invoiceNumber} for rider ${riderUid}`);
    const riderProfile = readFirestoreDocument('profiles', riderUid);
    const riderEmail = riderProfile && fieldString(riderProfile, 'email');
    if (riderEmail) file.addViewer(riderEmail);
    return response({ requestId, ok: true, invoiceNumber, driveFileId: file.getId(), driveUrl: 'https://drive.google.com/uc?export=download&id=' + file.getId(), name: fileName }, 'updaze-invoice-pdf');
  } catch (error) {
    console.error(error);
    return response({ requestId, ok: false, error: error instanceof Error ? error.message : 'Invoice PDF generation failed.' }, 'updaze-invoice-pdf');
  }
}

function fieldNumber(fields, name) {
  const value = fields && fields[name];
  if (!value) return 0;
  if (typeof value.doubleValue === 'number') return value.doubleValue;
  if (typeof value.integerValue === 'string' || typeof value.integerValue === 'number') return Number(value.integerValue);
  return 0;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
