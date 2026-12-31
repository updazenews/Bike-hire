const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const scriptSource = fs.readFileSync("apps-script/Code.gs", "utf8");

function notificationHarness({ docs, role, actorUid = "admin-uid" }) {
  const sent = [];
  const cache = new Map();
  const context = {
    console,
    readFirestoreDocument: (collection, id) => docs[`${collection}/${id}`] ?? null,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: name => name === "APP_BASE_URL" ? "https://fleet.updaze.co.za" : null,
      }),
    },
    getRequiredProperty: name => ({
      NOTIFICATION_EMAIL: "partners@updaze.co.za",
      SENDER_EMAIL: "info@updaze.co.za",
    })[name],
    GmailApp: {
      getAliases: () => ["info@updaze.co.za"],
      sendEmail: (...args) => sent.push(args),
    },
    CacheService: { getScriptCache: () => ({ get: key => cache.get(key), put: (key, value) => cache.set(key, value) }) },
  };
  docs[`profiles/${actorUid}`] = { role: { stringValue: role } };
  vm.runInNewContext(scriptSource, context, { filename: "apps-script/Code.gs" });
  context.readFirestoreDocument = (collection, id) => docs[`${collection}/${id}`] ?? null;
  context.getRequiredProperty = name => ({
    NOTIFICATION_EMAIL: "partners@updaze.co.za",
    SENDER_EMAIL: "info@updaze.co.za",
  })[name];
  return { context, sent };
}

test("agreement-ready mail is sent from the configured alias to the rider", () => {
  const docs = {
    "rentals/rental-1": { riderUid: { stringValue: "rider-1" }, riderId: { stringValue: "rider-1" }, agreementReference: { stringValue: "UPD-123" }, status: { stringValue: "pending_acceptance" }, agreementStatus: { stringValue: "pending" } },
    "riders/rider-1": { fullName: { stringValue: "Rider One" }, email: { stringValue: "rider@example.com" } },
  };
  const { context, sent } = notificationHarness({ docs, role: "partner_admin" });
  context.sendAuthorizedNotification("admin-uid", "rental_agreement_created", "rental-1");
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], "rider@example.com");
  assert.equal(sent[0][3].from, "info@updaze.co.za");
  assert.equal(sent[0][3].name, "Updaze Mobility Team");
  assert.equal(sent[0][3].replyTo, "info@updaze.co.za");
  assert.match(sent[0][3].htmlBody, /#142B3B/);
  assert.match(sent[0][3].htmlBody, /updaze-primary-logo\.png/);
  assert.match(sent[0][3].htmlBody, /Open Updaze Mobility/);
});

test("a rider cannot trigger the partner-only agreement-ready notification", () => {
  const docs = {
    "rentals/rental-1": { riderUid: { stringValue: "rider-1" }, riderId: { stringValue: "rider-1" }, agreementReference: { stringValue: "UPD-123" }, status: { stringValue: "pending_acceptance" }, agreementStatus: { stringValue: "pending" } },
    "riders/rider-1": { fullName: { stringValue: "Rider One" }, email: { stringValue: "rider@example.com" } },
  };
  const { context, sent } = notificationHarness({ docs, role: "rider", actorUid: "rider-1" });
  assert.throws(() => context.sendAuthorizedNotification("rider-1", "rental_agreement_created", "rental-1"), /partner administrator/);
  assert.equal(sent.length, 0);
});

test("a rider cannot notify partners about another rider's agreement response", () => {
  const docs = {
    "rentals/rental-1": { riderUid: { stringValue: "other-rider" }, riderId: { stringValue: "other-rider" }, agreementReference: { stringValue: "UPD-123" }, status: { stringValue: "active" }, agreementStatus: { stringValue: "accepted" }, acceptedByUid: { stringValue: "other-rider" } },
    "riders/other-rider": { fullName: { stringValue: "Other Rider" }, email: { stringValue: "other@example.com" } },
  };
  const { context, sent } = notificationHarness({ docs, role: "rider", actorUid: "rider-1" });
  assert.throws(() => context.sendAuthorizedNotification("rider-1", "rental_agreement_accepted", "rental-1"), /cannot send a response/);
  assert.equal(sent.length, 0);
});
