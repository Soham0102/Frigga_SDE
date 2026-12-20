/**
 * Transactions happen on a calendar day, not at an instant. Every date is therefore
 * stored as UTC midnight and exchanged as "YYYY-MM-DD" (months as "YYYY-MM"), so a
 * transaction never moves to another day because of a time zone.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

export const parseDay = (day) => new Date(`${day}T00:00:00.000Z`);
export const formatDay = (date) => date.toISOString().slice(0, 10);
export const monthOf = (day) => day.slice(0, 7);

export function isValidDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseDay(value);
  // "2026-02-31" parses to 3 March, so compare with the original text.
  return !Number.isNaN(date.getTime()) && formatDay(date) === value;
}

export const isValidMonth = (value) => /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);

export function addMonths(month, count) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + count, 1)).toISOString().slice(0, 7);
}

export function daysInMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

/** Half-open range [start, end), ready for a MongoDB filter. */
export function monthRange(from, to = from) {
  return { start: parseDay(`${from}-01`), end: parseDay(`${addMonths(to, 1)}-01`) };
}

/** Inclusive list of months: ("2026-01", "2026-03") gives three entries. */
export function listMonths(from, to) {
  const months = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) months.push(month);
  return months;
}

export const addDays = (date, count) => new Date(date.getTime() + count * DAY_MS);

/** How many days of `month` have passed on `today`: 0 for future months, all for past ones. */
export function elapsedDays(month, today) {
  const currentMonth = monthOf(today);
  if (month > currentMonth) return 0;
  if (month < currentMonth) return daysInMonth(month);
  return Number(today.slice(8, 10));
}
