export type ExpenseFrequency = "daily" | "weekly" | "fortnightly" | "monthly" | "quarterly" | "annually";
export type PayrollAmounts = { gross: number; paye: number; employeeUif: number; employerUif: number; sdl: number; otherDeductions: number };

export function nextRecurringExpenseDate(date: string, frequency: ExpenseFrequency): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) throw new Error("Enter a valid due date.");
  const current = new Date(`${date}T00:00:00Z`);
  if (frequency === "daily") current.setUTCDate(current.getUTCDate() + 1);
  else if (frequency === "weekly") current.setUTCDate(current.getUTCDate() + 7);
  else if (frequency === "fortnightly") current.setUTCDate(current.getUTCDate() + 14);
  else {
    const months = frequency === "monthly" ? 1 : frequency === "quarterly" ? 3 : 12;
    const day = current.getUTCDate();
    const monthIndex = current.getUTCMonth() + months;
    const year = current.getUTCFullYear() + Math.floor(monthIndex / 12);
    const month = ((monthIndex % 12) + 12) % 12;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(day, lastDay))).toISOString().slice(0, 10);
  }
  return current.toISOString().slice(0, 10);
}

export function calculatePayrollNet(amounts: PayrollAmounts): number {
  if (Object.values(amounts).some(value => !Number.isFinite(value) || value < 0)) throw new Error("Payroll amounts must be finite and non-negative.");
  const net = amounts.gross - amounts.paye - amounts.employeeUif - amounts.otherDeductions;
  if (net < 0) throw new Error("Employee deductions cannot exceed gross pay.");
  return Number(net.toFixed(2));
}

export function summarizePayroll(rows: Array<PayrollAmounts & { netPay: number }>) {
  const fields = ["gross", "paye", "employeeUif", "employerUif", "sdl", "otherDeductions", "netPay"] as const;
  const totals = Object.fromEntries(fields.map(field => [field, 0])) as Record<(typeof fields)[number], number>;
  rows.forEach(row => fields.forEach(field => {
    if (!Number.isFinite(row[field]) || row[field] < 0) throw new Error("Payroll amounts must be finite and non-negative.");
    totals[field] += row[field];
  }));
  for (const field of fields) totals[field] = Number(totals[field].toFixed(2));
  return totals;
}
