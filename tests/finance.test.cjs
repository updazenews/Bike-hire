const test = require("node:test");
const assert = require("node:assert/strict");
const finance = require("../.test-build/finance.js");

test("monthly funding repayment divides acquisition funding over twelve months", () => {
  assert.equal(finance.monthlyFundingRepayment(12000), 1000);
});

test("funding schedule rounds cents and preserves the approved amount", () => {
  const schedule = finance.fundingRepaymentSchedule(1000.01);
  assert.equal(schedule.length, 12);
  assert.equal(Number(schedule.reduce((sum, amount) => sum + amount, 0).toFixed(2)), 1000.01);
});

test("funding acquisition amount includes only purchase price and approved acquisition costs", () => {
  assert.equal(finance.reimbursableAcquisitionAmount(10000, 450), 10450);
});

test("funding balance cannot fall below zero", () => {
  assert.equal(finance.fundingBalance(1000, [400, 700]), 0);
});

test("distributable profit subtracts expenses, repayment, and reserve then applies configured shares", () => {
  assert.deepEqual(finance.distributableProfit({
    rentalIncomeReceived: 10000,
    operatingExpenses: 2000,
    scheduledFundingRepayment: 1000,
    businessReserves: 500,
    partnerOneShare: 60,
    partnerTwoShare: 40,
  }), { total: 6500, partnerOne: 3900, partnerTwo: 2600 });
});

test("profit validation requires partner shares to total one hundred percent", () => {
  assert.throws(() => finance.distributableProfit({
    rentalIncomeReceived: 100,
    operatingExpenses: 0,
    scheduledFundingRepayment: 0,
    businessReserves: 0,
    partnerOneShare: 60,
    partnerTwoShare: 30,
  }), /total 100%/);
});

test("monthly rental projection rejects invalid values", () => {
  assert.throws(() => finance.monthlyRentalProjection(-600, 2), /finite and non-negative/);
});
