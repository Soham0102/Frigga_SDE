# Architecture and design decisions

## Path of a request

`POST /api/budgets/2026-12/transfer` as an example:

1. `routes/index.js` matches the route and runs `requireAuth`, which reads the session cookie and loads the user.
2. `validate` checks the parameters, query and body against Zod schemas and puts the parsed result on `req.valid`. Controllers read nothing else, so unchecked input never reaches a query.
3. The controller calls `transferBudget` in the budget service.
4. The service checks the rules, updates MongoDB and throws an `ApiError` if something is not allowed.
5. `errorHandler` turns every error into the same JSON format. Unexpected errors are logged and answered with a general message.

Simple create, read, update and delete operations go from the controller straight to the model. Services exist where there is logic worth separating.

## Data model

| Collection | Main fields | Indexes |
|---|---|---|
| `users` | name, email, passwordHash, currency | unique email |
| `categories` | user, name, type, spendType, color | unique user + type + name, ignoring case |
| `transactions` | user, category, type, description, amount, date, status, note | user + date, user + category + date |
| `budgets` | user, month, allocations `[{ category, limit }]` | unique user + month |

## Decisions

### Money is stored as whole paise or cents
`0.1 + 0.2` is `0.30000000000000004` in JavaScript. Integers add up exactly. The client converts only when reading an input or displaying a value.

### Dates are calendar days
A purchase belongs to a day, not to an instant. Dates are stored as UTC midnight and exchanged as `YYYY-MM-DD`, so an entry never moves to another day. The client sends its own `today`, because at 2 a.m. in India it is still yesterday on a UTC server. Passing it in also makes the results repeatable in tests.

### One budget document per month
Moving money between two categories changes two limits. Because both are in one document, a single `updateOne` changes both or neither. With one document per category this would need a multi-document transaction, which requires a MongoDB replica set. The update also repeats the "enough left" condition in its filter, so two transfers at the same moment cannot spend the same money twice. A test covers this.

### The budget engine is pure
`services/budgetEngine.js` has no database access and no clock. The same function evaluates a budget as it is and as it would be after a purchase, so the two screens cannot disagree.

### Fixed and variable categories
Projecting a daily rate from rent paid on the 1st would predict thirty rents. Fixed categories keep their limit reserved until the month is over instead.

### A purchase check is added as pending
The purchase counts as committed money, but it does not raise the daily rate. Buying shoes once does not mean buying shoes every day.

### The comparison uses the same number of days
Twelve days of December against all of November would always look like saving. The dashboard compares the 1st to the 12th of both months.

### The session is an httpOnly cookie
Scripts in the page cannot read it, unlike a token in `localStorage`. `SameSite=Lax` keeps other sites from sending it with a form post. The Vite proxy in development and static hosting in production keep client and API on one origin, so no CORS setup is needed.

### The type is copied from the category
A transaction stores `type` so totals need no join. The server always takes it from the category, and the type of a category cannot change later, so the two cannot drift apart.

### Server state lives in TanStack Query
Nearly all client state is a copy of server data. After any change, all active queries refresh. That costs a few extra requests and removes a whole class of bugs with outdated numbers. No separate state library is needed.

## Security summary

- Passwords are hashed with bcrypt, and the hash is excluded from queries by default.
- Every query is limited to the signed-in user. Another user's record answers with 404, the same as a missing one.
- Zod accepts only expected types, so query operators such as `{ "$ne": null }` are rejected.
- Sign-in and registration are limited to 30 attempts per 15 minutes and address.
- CSV cells that start with `=`, `+`, `-` or `@` are neutralised, so a spreadsheet does not run them as formulas.
- Helmet sets a content security policy and other security headers.
