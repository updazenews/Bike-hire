export const DEFAULT_WEEKLY_RENTAL = 600;
export const FUNDING_TERM_MONTHS = 12;

export function zar(value: number): string {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function monthlyFundingRepayment(reimbursableAmount: number): number {
  if (!Number.isFinite(reimbursableAmount) || reimbursableAmount < 0) {
    throw new Error("Reimbursable amount must be a non-negative number.");
  }
  return Number((reimbursableAmount / FUNDING_TERM_MONTHS).toFixed(2));
}

export function fundingRepaymentSchedule(reimbursableAmount: number): number[] {
  const monthly = monthlyFundingRepayment(reimbursableAmount);
  const schedule = Array.from({ length: FUNDING_TERM_MONTHS }, () => monthly);
  schedule[FUNDING_TERM_MONTHS - 1] = Number((reimbursableAmount - monthly * (FUNDING_TERM_MONTHS - 1)).toFixed(2));
  return schedule;
}

export function fundingBalance(totalApproved: number, repayments: number[]): number {
  if (!Number.isFinite(totalApproved) || totalApproved < 0 || repayments.some(amount => !Number.isFinite(amount) || amount < 0)) {
    throw new Error("Funding amounts must be finite, non-negative numbers.");
  }
  const paid = repayments.reduce((sum, amount) => sum + amount, 0);
  return Number(Math.max(0, totalApproved - paid).toFixed(2));
}

export function reimbursableAcquisitionAmount(purchasePrice: number, approvedAcquisitionCosts: number): number {
  if ([purchasePrice, approvedAcquisitionCosts].some(amount => !Number.isFinite(amount) || amount < 0)) {
    throw new Error("Acquisition amounts must be finite, non-negative numbers.");
  }
  return Number((purchasePrice + approvedAcquisitionCosts).toFixed(2));
}

export function distributableProfit(input: {
  rentalIncomeReceived: number;
  operatingExpenses: number;
  scheduledFundingRepayment: number;
  businessReserves: number;
  partnerOneShare?: number;
  partnerTwoShare?: number;
}) {
  const { rentalIncomeReceived, operatingExpenses, scheduledFundingRepayment, businessReserves, partnerOneShare = 50, partnerTwoShare = 50 } = input;
  const values = [rentalIncomeReceived, operatingExpenses, scheduledFundingRepayment, businessReserves, partnerOneShare, partnerTwoShare];
  if (values.some(value => !Number.isFinite(value) || value < 0)) throw new Error("Profit inputs must be finite, non-negative numbers.");
  if (partnerOneShare + partnerTwoShare !== 100) throw new Error("Partner shares must total 100%.");
  const amount = Math.max(
    0,
    rentalIncomeReceived - operatingExpenses - scheduledFundingRepayment - businessReserves,
  );
  const partnerOne = Number((amount * (partnerOneShare / 100)).toFixed(2));
  return { total: Number(amount.toFixed(2)), partnerOne, partnerTwo: Number((amount - partnerOne).toFixed(2)) };
}

export function monthlyRentalProjection(weeklyRate: number, motorcycles: number): number {
  if (![weeklyRate, motorcycles].every(Number.isFinite) || weeklyRate < 0 || motorcycles < 0) {
    throw new Error("Rental projection inputs must be finite and non-negative.");
  }
  return Number((weeklyRate * motorcycles * (52 / 12)).toFixed(2));
}
