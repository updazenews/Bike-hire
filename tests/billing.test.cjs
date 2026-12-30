const test = require("node:test");
const assert = require("node:assert/strict");
const billing = require("../.test-build/billing.js");

test("weekly invoices start on the next Wednesday after acceptance in Johannesburg", () => {
  assert.equal(billing.nextWednesdayDate(new Date("2026-12-30T09:00:00Z")), "2027-01-06");
});

test("weekly invoice schedule continues each Wednesday through the agreement end date", () => {
  assert.deepEqual(billing.weeklyInvoiceDates(new Date("2026-12-30T09:00:00Z"), "2027-01-20"), ["2027-01-06", "2027-01-13", "2027-01-20"]);
});

test("open-ended agreement returns only the next invoice date for explicit later generation", () => {
  assert.deepEqual(billing.weeklyInvoiceDates(new Date("2026-12-30T09:00:00Z")), ["2027-01-06"]);
});

test("weekly rent is due at 20:00 Johannesburg time on Wednesday", () => {
  assert.equal(billing.wednesdayDueAt("2027-01-06").toISOString(), "2027-01-06T18:00:00.000Z");
});

test("late fee starts after the due time and accrues R50 for each started late day", () => {
  const dueAt = billing.wednesdayDueAt("2027-01-06");
  assert.deepEqual(billing.calculateLateFee(dueAt, new Date(dueAt.getTime() + 1)), { overdueDays: 1, fee: 50 });
  assert.deepEqual(billing.calculateLateFee(dueAt, new Date(dueAt.getTime() + 24 * 60 * 60 * 1000)), { overdueDays: 1, fee: 50 });
  assert.deepEqual(billing.calculateLateFee(dueAt, new Date(dueAt.getTime() + 24 * 60 * 60 * 1000 + 1)), { overdueDays: 2, fee: 100 });
});

test("an agreed extension pauses the late fee until the extended deadline", () => {
  const dueAt = billing.wednesdayDueAt("2027-01-06");
  const extended = billing.wednesdayDueAt("2027-01-13");
  assert.deepEqual(billing.calculateLateFee(dueAt, new Date("2027-01-12T12:00:00Z"), extended), { overdueDays: 0, fee: 0 });
});
