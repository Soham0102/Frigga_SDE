/**
 * Spreadsheets run cells that start with = + - @ as formulas. A description such as
 * "=HYPERLINK(...)" would then execute on the reader's machine, so text gets a leading quote.
 */
function escapeCell(value) {
  if (typeof value === 'number') return String(value);
  const text = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
}
