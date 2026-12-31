const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const rules = fs.readFileSync("firestore.rules", "utf8");

function section(start, end) {
  const from = rules.indexOf(start);
  const to = rules.indexOf(end, from + start.length);
  assert.notEqual(from, -1, `Missing rules section: ${start}`);
  assert.notEqual(to, -1, `Missing rules section after: ${start}`);
  return rules.slice(from, to);
}

test("rider motorcycle reads are limited to their reserved or active assigned bike", () => {
  const motorcycles = section("match /motorcycles/{motorcycleId}", "match /riders/{riderId}");
  assert.match(motorcycles, /allow get:[\s\S]*riderOwnsReservedMotorcycle\(motorcycleId\)[\s\S]*riderOwnsActiveMotorcycle\(motorcycleId\)/);
  assert.match(motorcycles, /allow list:[\s\S]*resource\.data\.currentRiderUid == request\.auth\.uid/);
  const activeHelper = section("function riderOwnsActiveMotorcycle", "function hasPermission");
  assert.match(activeHelper, /resource\.data\.currentRiderUid == request\.auth\.uid/);
  assert.match(activeHelper, /data\.status == 'active'/);
  assert.match(activeHelper, /data\.agreementStatus == 'accepted'/);
});

test("weekly inspections are rider-owned, tied to an active assignment, and immutable", () => {
  const inspections = section("match /weeklyInspections/{inspectionId}", "match /maintenanceRecords/{recordId}");
  assert.match(inspections, /allow get, list:[\s\S]*resource\.data\.riderUid == request\.auth\.uid/);
  assert.match(inspections, /allow create: if isRider\(\)/);
  assert.match(inspections, /request\.resource\.data\.riderUid == request\.auth\.uid/);
  assert.match(inspections, /data\.status == 'active'/);
  assert.match(inspections, /data\.agreementStatus == 'accepted'/);
  assert.match(inspections, /data\.motorcycleId == request\.resource\.data\.motorcycleId/);
  assert.match(inspections, /photoDriveFileIds\.size\(\) >= 2/);
  assert.match(inspections, /allow update, delete: if false/);
});
