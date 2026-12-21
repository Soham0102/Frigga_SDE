# ExpenseFlow

**Expense management that tells you whether your budget will last the month, not only what you have already spent.**

Built with MongoDB, Express, React and Node.js. Developed by **Soham Tawari**.

![Dashboard](docs/screenshots/dashboard.png)

## The problem

Most expense trackers look backwards. They show that 60% of the food budget is gone, but not whether that is fine (it is the 25th) or a problem (it is the 8th). By the time a budget turns red, the money is spent.

ExpenseFlow adds three forward-looking answers to the usual record keeping:

| Question | Feature |
|---|---|
| Will this budget last? | **Budget pace** forecasts the month-end total of each category and names the day the money runs out. |
| Can I buy this? | **Can I afford it?** tests a purchase against the forecast *before* the money is spent: yes, only if you slow down, or no. |
| What if I really want it? | **Make room** finds categories expected to finish with money left and moves part of their limit in one click. |

## Features

- **Transactions:** add, edit and delete income and expenses; search, filter, sort and paginate. Upcoming bills can be recorded as pending.
- **Categories:** starter set on sign-up, plus your own. Expense categories are *variable* (food) or *fixed* (rent), which changes how they are forecast.
- **Monthly budgets:** a limit per category, copied from the previous month if you like.
- **Dashboard:** spending and income compared with the same days of last month, safe-to-spend per day, category breakdown, trends and budgets that need attention.
- **Reports:** any range up to 36 months, with CSV export and a print layout for saving as PDF.
- **Accounts:** registration and sign-in, with each user's data kept separate. INR, USD, EUR and GBP.
- Light and dark theme, responsive down to phones, usable with a keyboard.

| Can I afford it? | Budget pace |
|---|---|
| ![Purchase check](docs/screenshots/afford.png) | ![Budget](docs/screenshots/budget.png) |
| **Transactions** | **Reports** |
| ![Transactions](docs/screenshots/transactions.png) | ![Reports](docs/screenshots/reports.png) |
| **Dark theme** | **Phone** |
| ![Dark dashboard](docs/screenshots/dashboard-dark.png) | <img src="docs/screenshots/mobile-budget.png" alt="Budget on a phone" width="260"> |

## Quick start (no database needed)

Requires Node.js 20.19 or newer.

```bash
npm install
npm run demo
```

Open <http://localhost:5173> and sign in with `demo@expenseflow.app` / `demo1234`.

The demo runs on a temporary in-memory MongoDB with 14 months of sample data. The first start downloads a MongoDB binary (about 80 MB). Data is lost when you stop it.

## Run with your own MongoDB

1. Install the dependencies: `npm install`
2. Create the configuration: `cp server/.env.example server/.env`
3. Set these values in `server/.env`:

   | Variable | Meaning |
   |---|---|
   | `MONGODB_URI` | Local MongoDB or a MongoDB Atlas connection string |
   | `JWT_SECRET` | Long random string that signs the sessions |
   | `PORT` | API port, 5000 by default. If you change it, start the client with `API_URL=http://localhost:<port>` |

4. Optional, add the demo account: `npm run seed` (this replaces an existing demo account and nothing else)
5. Start the API and the client: `npm run dev`, then open <http://localhost:5173>

### All commands

| Command | What it does |
|---|---|
| `npm run demo` | API with in-memory database and sample data, plus the client |
| `npm run dev` | API and client with reload, using `server/.env` |
| `npm test` | All server and client tests |
| `npm run lint` | ESLint |
| `npm run build` | Production build of the client |
| `npm start` | API only. With `NODE_ENV=production` it also serves the built client, so one process runs everything |

## Technologies

| Part | Used |
|---|---|
| Database | MongoDB with Mongoose |
| API | Node.js, Express 5, Zod (validation), JSON Web Tokens, bcrypt, Helmet, express-rate-limit |
| Client | React 19, Vite, React Router, TanStack Query, Recharts, plain CSS with custom properties |
| Quality | Vitest, Supertest, Testing Library, mongodb-memory-server, ESLint, GitHub Actions |

## Architecture

```mermaid
flowchart LR
  subgraph Client[React client]
    Pages --> Hooks[Query hooks] --> Fetch[API client]
  end
  subgraph Server[Express API]
    Routes[Routes: auth + validation] --> Controllers --> Services
    Services --> Engine[Budget engine: pure functions]
    Controllers --> Models
    Services --> Models[Mongoose models]
  end
  Fetch -- "JSON + httpOnly cookie" --> Routes
  Models --> DB[(MongoDB)]
```

```text
server/
  src/
    routes/        every endpoint with its validation, on one page
    middleware/    session, validation, error format
    controllers/   read the request, send the response
    services/      budget engine, budgets, analytics, sample data
    models/        User, Category, Transaction, Budget
    validators/    Zod schemas
  tests/
client/
  src/
    api/           fetch wrapper and query hooks
    pages/         one file per screen
    components/    ui, layout, charts, transactions, budget
    hooks/ utils/ styles/
  tests/
docs/              architecture, API reference, testing
```

### How the forecast works

For variable categories:

```text
weight     = days elapsed / days in month
daily rate = weight × this month's average + (1 − weight) × average of the last 3 months
forecast   = spent + pending + daily rate × days left
```

Early in the month one large shop would distort the average, so history counts more. Later, this month's own pace takes over. Fixed categories are not extrapolated (rent paid on the 1st is not paid 30 times); their limit stays reserved until the month ends.

The reasons behind this and other decisions are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). All endpoints are in [docs/API.md](docs/API.md).

## Testing

77 automated tests cover the budget engine, the API against a real MongoDB, and the client form and formatting logic. See [docs/TESTING.md](docs/TESTING.md) for the covered workflows, the bugs found on the way and the known limitations.

## AI development experience

#	Task given to Code0	How it helped	What I verified myself	Outcome
1	Review the budget forecasting engine and check whether the month-end spending predictions are logically correct for variable and fixed expense categories.	Helped identify edge cases and improve the forecasting logic.	Tested calculations with different spending patterns, elapsed days and pending transactions.	Improved forecast reliability and handled edge cases.
2	Review the backend API structure and identify potential issues in authentication, validation and error handling.	Helped improve the separation of routes, controllers, services and middleware.	Verified API responses, JWT authentication, input validation and unauthorized requests.	Improved backend consistency and security.
3	Analyze the transaction and budget management features for missing scenarios and potential bugs.	Suggested improvements for transaction handling, budget updates and category management.	Tested adding, editing, deleting and filtering transactions and updating monthly budgets.	Improved feature reliability and data handling.
4	Review the React frontend for usability, responsiveness and inefficient API data fetching.	Helped identify UI improvements and opportunities to optimize query handling.	Tested dashboard navigation, forms, charts, filters and layouts on different screen sizes.	Improved user experience and frontend consistency.
5	Review the automated test coverage and suggest additional test cases for critical application workflows.	Helped identify missing test scenarios and strengthen the testing approach.	Ran the test suite, checked failures and verified the expected results.	Strengthened application quality and regression testing.
## Author

Developed by **Soham Tawari**. Released under the [MIT License](LICENSE).
