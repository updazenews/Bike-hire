const test = require("node:test");
const assert = require("node:assert/strict");
const operations = require("../.test-build/operations.js");

test("recurring expense dates support daily, weekly and fortnightly schedules", () => {
  assert.equal(operations.nextRecurringExpenseDate("2026-12-30", "daily"), "2026-12-31");
  assert.equal(operations.nextRecurringExpenseDate("2026-12-30", "weekly"), "2027-01-06");
  assert.equal(operations.nextRecurringExpenseDate("2026-12-30", "fortnightly"), "2027-01-13");
});

test("monthly and quarterly reminders clamp to a valid month end", () => {
  assert.equal(operations.nextRecurringExpenseDate("2027-01-31", "monthly"), "2027-02-28");
  assert.equal(operations.nextRecurringExpenseDate("2026-11-30", "quarterly"), "2027-02-28");
});

test("annual reminders preserve leap day by clamping to February month end", () => {
  assert.equal(operations.nextRecurringExpenseDate("2024-02-29", "annually"), "2025-02-28");
});

test("payroll net excludes employer levies and subtracts employee deductions", () => {
  assert.equal(operations.calculatePayrollNet({ gross: 20000, paye: 1500, employeeUif: 177.12, employerUif: 177.12, sdl: 200, otherDeductions: 500 }), 17822.88);
});

test("payroll rejects deductions above gross and summarizes payroll totals", () => {
  assert.throws(() => operations.calculatePayrollNet({ gross: 100, paye: 101, employeeUif: 0, employerUif: 0, sdl: 0, otherDeductions: 0 }), /exceed gross/);
  assert.deepEqual(operations.summarizePayroll([{ gross: 1000, paye: 100, employeeUif: 10, employerUif: 10, sdl: 10, otherDeductions: 20, netPay: 870 }]), { gross: 1000, paye: 100, employeeUif: 10, employerUif: 10, sdl: 10, otherDeductions: 20, netPay: 870 });
});
