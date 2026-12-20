/** Dates are exchanged with the API as "YYYY-MM-DD" and months as "YYYY-MM". */
const pad = (number) => String(number).padStart(2, '0');

/** Today in the user's own time zone; toISOString() would give the UTC day. */
export function today(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const currentMonth = () => today().slice(0, 7);

export function addMonths(month, count) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + count, 1)).toISOString().slice(0, 7);
}

function format(value, options) {
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(new Date(value));
}

export const formatDay = (day) => format(day, { day: '2-digit', month: 'short', year: 'numeric' });
export const formatShortDay = (day) => format(day, { day: 'numeric', month: 'short' });
export const formatMonth = (month) => format(`${month}-01`, { month: 'long', year: 'numeric' });
export const formatShortMonth = (month) => format(`${month}-01`, { month: 'short', year: '2-digit' });

export const dayInMonth = (month, day) => `${month}-${pad(day)}`;
