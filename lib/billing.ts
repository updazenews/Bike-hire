const JOHANNESBURG_OFFSET = "+02:00";
const DAY_MS = 24 * 60 * 60 * 1000;

export function nextWednesdayDate(after: Date): string {
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(after);
  const [year, month, day] = localDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const daysAhead = ((3 - weekday + 7) % 7) || 7;
  return new Date(Date.UTC(year, month - 1, day + daysAhead)).toISOString().slice(0, 10);
}

export function wednesdayDueAt(dueDate: string): Date {
  return new Date(`${dueDate}T20:00:00${JOHANNESBURG_OFFSET}`);
}

export function weeklyInvoiceDates(acceptedAt: Date, endDate?: string): string[] {
  const dates: string[] = [];
  let dueDate = nextWednesdayDate(acceptedAt);
  while (!endDate || dueDate <= endDate) {
    dates.push(dueDate);
    if (!endDate) break;
    const next = new Date(`${dueDate}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 7);
    dueDate = next.toISOString().slice(0, 10);
  }
  return dates;
}

export function calculateLateFee(dueAt: Date, now: Date, arrangementUntil?: Date | null): { overdueDays: number; fee: number } {
  const deadline = arrangementUntil && arrangementUntil > dueAt ? arrangementUntil : dueAt;
  const elapsed = now.getTime() - deadline.getTime();
  const overdueDays = elapsed > 0 ? Math.ceil(elapsed / DAY_MS) : 0;
  return { overdueDays, fee: overdueDays * 50 };
}
