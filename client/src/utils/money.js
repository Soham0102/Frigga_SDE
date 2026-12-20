/** Amounts are integers in minor units (paise, cents) everywhere except on screen. */
const LOCALES = { INR: 'en-IN', USD: 'en-US', EUR: 'en-IE', GBP: 'en-GB' };

export function formatMoney(minorUnits, currency, { decimals = 0, compact = false } = {}) {
  return new Intl.NumberFormat(LOCALES[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: compact ? 0 : decimals,
    maximumFractionDigits: compact ? 1 : decimals,
    notation: compact ? 'compact' : 'standard',
  }).format(minorUnits / 100);
}

export const currencySymbol = (currency) =>
  new Intl.NumberFormat(LOCALES[currency], { style: 'currency', currency })
    .formatToParts(0)
    .find((part) => part.type === 'currency').value;

/**
 * "1,250.5" -> 125050. Works on the text instead of multiplying by 100, because
 * 1.005 * 100 is 100.49999999999999. Returns null for anything that is not an amount.
 */
export function parseAmount(text) {
  const match = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(String(text).replace(/[,\s]/g, ''));
  if (!match) return null;
  const [, whole, fraction = ''] = match;
  return Number(whole + fraction.padEnd(2, '0'));
}

/** Minor units as text for an input field: 125050 -> "1250.50", 125000 -> "1250". */
export const toAmountInput = (minorUnits) =>
  minorUnits % 100 === 0 ? String(minorUnits / 100) : (minorUnits / 100).toFixed(2);
