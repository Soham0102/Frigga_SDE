# API reference

Base path: `/api`. Requests and responses are JSON. All endpoints except health, register, login and logout need the session cookie that register and login set.

**Amounts** are integers in minor units: `125050` means 1,250.50. **Dates** are `YYYY-MM-DD`, **months** are `YYYY-MM`. `today` is the current day of the user.

## Errors

```json
{
  "error": {
    "message": "Please check the highlighted fields",
    "fields": { "amount": "Amount must be more than zero" }
  }
}
```

`fields` is only present when the problem belongs to specific inputs.

| Status | Meaning |
|---|---|
| 400 | Invalid input or a broken rule |
| 401 | Not signed in, or session expired |
| 404 | Not found, or owned by another user |
| 409 | Conflict: duplicate, in use, or changed in the meantime |
| 413 | Request body larger than 100 kB |
| 429 | Too many sign-in attempts |
| 500 | Unexpected error |

## Account

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/health` | | `{ status }` |
| POST | `/auth/register` | `name`, `email`, `password`, `currency?` | 201 `{ user }` |
| POST | `/auth/login` | `email`, `password` | `{ user }` |
| POST | `/auth/logout` | | 204 |
| GET | `/auth/me` | | `{ user }` |
| PATCH | `/auth/me` | `name?`, `currency?` | `{ user }` |

## Categories

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/categories` | | `{ categories }` with `transactionCount` |
| POST | `/categories` | `name`, `type`, `color`, `spendType?` | 201 `{ category }` |
| PATCH | `/categories/:id` | `name?`, `color?`, `spendType?` | `{ category }` |
| DELETE | `/categories/:id` | | 204, or 409 while transactions use it |

`type`: `income`, `expense`. `spendType`: `variable`, `fixed`. `color`: `orange`, `red`, `blue`, `teal`, `violet`, `pink`, `slate`.

## Transactions

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/transactions` | | `{ transactions, pagination }` |
| POST | `/transactions` | `description`, `amount`, `category`, `date`, `status?`, `note?` | 201 `{ transaction }` |
| PATCH | `/transactions/:id` | any of the above | `{ transaction }` |
| DELETE | `/transactions/:id` | | 204 |

Query parameters of the list: `page`, `limit` (up to 100), `search`, `type`, `status`, `category`, `from`, `to`, `sort` (`date`, `-date`, `amount`, `-amount`).

The type follows from the category. `status` is `completed` or `pending`; a future date must be `pending`.

## Budgets

All budget endpoints need `?today=` and answer with the recalculated budget.

| Method | Path | Body |
|---|---|---|
| GET | `/budgets/:month` | |
| PUT | `/budgets/:month` | `allocations: [{ category, limit }]`, replaces all limits |
| POST | `/budgets/:month/copy-previous` | |
| POST | `/budgets/:month/transfer` | `from`, `to`, `amount` |

One entry of `items`:

```json
{
  "category": { "id": "...", "name": "Shopping", "type": "expense", "spendType": "variable", "color": "blue" },
  "limit": 600000,
  "spent": 485800,
  "pending": 0,
  "remaining": 114200,
  "projected": 761900,
  "status": "at-risk",
  "dailyRate": 21200,
  "safePerDay": 8157,
  "runsOutOnDay": 24
}
```

`status` is `on-track`, `at-risk` (the forecast passes the limit) or `over`.

## Purchase check

`POST /insights/afford` with `category`, `amount` and `today`. Nothing is saved.

| Field | Meaning |
|---|---|
| `verdict` | `yes`, `tight`, `no` or `no-budget` |
| `shortfall` | how far the forecast passes the limit with this purchase |
| `before`, `after` | the budget without and with the purchase |
| `donors` | up to three categories expected to have at least `shortfall` left |

## Analytics and reports

| Method | Path | Query | Answer |
|---|---|---|---|
| GET | `/analytics/summary` | `month`, `today` | income and expense with change, category breakdown |
| GET | `/analytics/trends` | `range` (`6m`, `ytd`, `all`), `today` | monthly totals of the three largest variable categories |
| GET | `/reports` | `from`, `to` (months) | totals, savings rate, months, categories |
| GET | `/reports/export.csv` | `from`, `to` (months) | CSV file, pending entries included |

Analytics and reports count completed transactions only.
