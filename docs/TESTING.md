# Testing

```bash
npm test
```

The API tests run against a real MongoDB started in memory, not against mocks, so indexes, aggregations and atomic updates are tested as well. GitHub Actions runs lint, tests and build on every push.

## Automated tests

| File | Tests | Covers |
|---|---|---|
| `server/tests/budgetEngine.test.js` | 15 | Forecast, history weighting, fixed bills, run-out day, verdicts, donor selection, limit of zero |
| `server/tests/accounts.test.js` | 10 | Registration, sign-in and sign-out, forged tokens, query operators as input, category rules, error format |
| `server/tests/transactions.test.js` | 12 | Create, edit, delete, invalid input, filters, pagination, separation of users |
| `server/tests/budgets.test.js` | 7 | Saving, copying, transfers, simultaneous transfers, purchase check |
| `server/tests/analytics.test.js` | 8 | Same-day comparison, short months, empty months, reports, CSV |
| `server/tests/utils.test.js` | 5 | Dates, CSV escaping, percentages |
| `client/tests/utils.test.js` | 16 | Reading and formatting amounts, local dates, query strings, budget texts |
| `client/tests/TransactionForm.test.jsx` | 4 | Validation, request body, API errors next to their field, category filter |

## Workflows checked in the browser

Checked in Chrome against the development and the production build, with a new account and with the demo account:

1. Register with invalid and valid data, sign in with a wrong password, sign out, sign in as another user without seeing old data.
2. Add, search, edit and delete a transaction. Try an invalid amount and a completed transaction in the future.
3. Set a budget, check a purchase that does not fit, move money from another category, see the answer change, record the purchase.
4. Create a duplicate category and delete one that is in use.
5. Change the currency, switch the theme and reload.
6. Export the CSV and print a report to PDF.
7. Open every page at a width of 390 px and check that nothing scrolls sideways.

## Bugs found and fixed

| Found | Cause | Fix |
|---|---|---|
| The transactions page scrolled sideways on phones | The visually hidden "Actions" header was positioned outside the scrolling table | `.table-scroll` became its positioning parent |
| The development server answered 500 while the production build worked | Two major versions of Vite were installed, one through Vitest | Aligned both on one version |
| `npm audit` reported critical problems in the MongoDB driver | Older major version of Mongoose | Upgraded Mongoose and the test tools, 0 reported afterwards |
| The trend chart was hard to read | Rent, a flat and large line, compressed the other categories | The trend shows variable categories only |
| A report printed from dark mode would have used black pages | Dark colours also applied to print | Limited them to screens |

## Known limitations

- The forecast assumes steady spending. It does not know about weekends, holidays or a planned trip unless that is recorded as pending.
- Without earlier months, a forecast in the first days of the first month rests on very little data.
- Changing the currency changes the symbol and does not convert amounts.
- Recurring transactions have to be entered each month.
- There is no password reset or email confirmation, because no mail service is connected.
- Signing out removes the cookie. A token copied before that stays valid until it expires after 7 days.
- Sign-in attempts are counted in memory, so several server instances would count separately.
- Accounts are personal. Shared team budgets would need memberships and roles.
