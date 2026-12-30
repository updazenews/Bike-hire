/**
 * Updaze Mobility private Drive upload and email notification endpoint.
 * Deploy as a web app that executes as the managed Workspace account.
 */
const UPLOAD_TYPES = new Set(['identity', 'passport', 'licence', 'address', 'kinIdentity', 'kinAddress', 'registration', 'insurance', 'proof_of_ownership', 'purchase_invoice', 'roadworthy', 'other', 'other_vehicle']);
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
    if (params.action === 'email_notification') return handleEmailNotification(params, requestId);
    const token = String(params.idToken || '');
    const ownerUid = String(params.ownerUid || '');
    const ownerType = String(params.ownerType || 'rider');
    const documentType = String(params.documentType || '');
    const mimeType = String(params.mimeType || '');
    const base64 = String(params.fileBase64 || '');
    if (!token || !/^[A-Za-z0-9_-]{20,128}$/.test(ownerUid)) throw new Error('Invalid request.');
    if (!UPLOAD_TYPES.has(documentType) || !MIME_TYPES.has(mimeType)) throw new Error('Unsupported document type.');
    if (!base64 || base64.length > Math.ceil(MAX_BYTES * 4 / 3) + 8) throw new Error('File exceeds 10 MB.');

    console.log(`Drive upload ${requestId}: validating Firebase token.`);
    const actor = verifyFirebaseToken(token);
    console.log(`Drive upload ${requestId}: checking profile access.`);
    authorizeUpload(actor.uid, ownerUid, ownerType);
    enforceRateLimit(actor.uid);

    const bytes = Utilities.base64Decode(base64);
    if (bytes.length === 0 || bytes.length > MAX_BYTES) throw new Error('File exceeds 10 MB.');
    const ext = mimeType === 'application/pdf' ? 'pdf' : mimeType === 'image/jpeg' ? 'jpg' : 'png';
    const safeName = `${documentType}-${new Date().toISOString().replace(/[:.]/g, '-')}.${ext}`;
    const blob = Utilities.newBlob(bytes, mimeType, safeName);
    const rootId = getRequiredProperty('DRIVE_FOLDER_ID');
    const root = DriveApp.getFolderById(rootId);
    const folderName = ownerType === 'motorcycle' ? `bike-${ownerUid}` : ownerUid;
    const folders = root.getFoldersByName(folderName);
    const applicantFolder = folders.hasNext() ? folders.next() : root.createFolder(folderName);
    const file = applicantFolder.createFile(blob);
    console.log(`Drive upload ${requestId}: file created.`);
    file.setDescription(`Updaze Mobility ${ownerType} document: ${documentType}`);

    return response({ requestId, ok: true, driveFileId: file.getId(), driveUrl: file.getUrl(), name: safeName, contentType: mimeType, size: bytes.length });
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
  const appUrl = getRequiredProperty('APP_BASE_URL').replace(/\/$/, '');
  const sender = getRequiredProperty('SENDER_EMAIL').toLowerCase();
  const replyTo = 'info@updaze.co.za';
  const aliases = GmailApp.getAliases().map(address => address.toLowerCase());
  if (!aliases.includes(sender)) throw new Error('Configure the sender address as a Gmail “Send mail as” alias for the Apps Script account.');
  const cache = CacheService.getScriptCache();
  let recipients;
  let subject;
  let body;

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
  } else if (eventType.startsWith('rental_agreement_')) {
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

    if (eventType === 'rental_agreement_created') {
      if (actorRole !== 'partner_admin') throw new Error('Only a partner administrator can send a new agreement notification.');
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

  const cacheKey = `mail:${eventType}:${entityId}`;
  if (cache.get(cacheKey)) return { alreadySent: true };
  recipients.forEach(message => GmailApp.sendEmail(message.to, message.subject, message.body, { from: sender, name: 'Updaze Mobility Team', replyTo }));
  cache.put(cacheKey, new Date().toISOString(), 21600);
  return { sent: true };
}

function fieldString(fields, name) {
  const value = fields && fields[name];
  return value && typeof value.stringValue === 'string' ? value.stringValue : '';
}

function authorizeUpload(actorUid, ownerUid, ownerType) {
  const actor = readFirestoreDocument('profiles', actorUid);
  if (!actor) throw new Error('A rider profile is required before uploading.');
  const role = actor.role && actor.role.stringValue;
  if (ownerType === 'motorcycle') {
    if (role !== 'partner_admin') throw new Error('Only a partner administrator can upload motorcycle documents.');
    if (!readFirestoreDocument('motorcycles', ownerUid)) throw new Error('Motorcycle record not found.');
    return;
  }
  if (ownerType !== 'rider') throw new Error('Invalid document owner type.');
  if (role === 'rider' && actorUid === ownerUid) return;
  if (role !== 'partner_admin') throw new Error('You are not allowed to upload this document.');
  const rider = readFirestoreDocument('riders', ownerUid);
  if (!rider) throw new Error('Rider profile not found.');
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

function response(data, messageType) {
  const type = messageType || 'updaze-drive-upload';
  const safe = JSON.stringify({ type, ...data });
  return HtmlService.createHtmlOutput(`<script>window.top.postMessage(${safe}, '*');</script>`)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
