import { useCallback } from 'react';
import { useUser } from '../api/hooks.js';
import { formatMoney } from '../utils/money.js';

/** formatMoney with the currency of the signed-in user already filled in. */
export function useMoney() {
  const { currency } = useUser();
  return useCallback((amount, options) => formatMoney(amount, currency, options), [currency]);
}
