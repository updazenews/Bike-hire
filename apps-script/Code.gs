/**
 * Updaze Mobility private Drive upload endpoint.
 * Deploy as a web app that executes as the Drive folder owner.
 * Configure the three script properties documented in README.md before deployment.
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

function response(data) {
  const safe = JSON.stringify({ type: 'updaze-drive-upload', ...data });
  return HtmlService.createHtmlOutput(`<script>window.top.postMessage(${safe}, '*');</script>`)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
