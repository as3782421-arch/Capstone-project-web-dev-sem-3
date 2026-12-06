# 💰 FinTrack: Personal Finance & Expense Management System

A full stack MERN web application (MongoDB, Express, React, Node.js) that helps users record income and expenses,
set monthly budgets, track savings goals and understand their spending through charts.

> Capstone project, Full Stack Web Development. Theme: **Personal Finance & Expense Management System**.

**Live app:** `<paste your Render link here>`  |  **Demo login:** `demo@fintrack.com` / `demo123` (after running `npm run seed`)

## Features

**Required by the theme**
- User registration, login and logout (JWT in an httpOnly cookie, passwords hashed with bcrypt)
- Add, view, update and delete transactions
- Income and expense categories (defaults are created for every new user; users can add, rename, delete)
- Monthly budget management
- Expense analytics and charts (spending by category, 6-month income vs expense)
- Transaction history with search, filters, sorting and pagination

**Extra features beyond the minimum**
1. **Smart budget alerts**: every budget shows progress; at 80% a warning appears and at 100% it turns red. Alerts also show on the dashboard.
2. **Savings goals**: set a target and deadline, add money towards it, watch the progress bar.
3. **CSV export**: download the (filtered) transactions as a spreadsheet file.
4. **Admin panel (role-based access)**: platform statistics, user list, delete a user with all their data.
5. Dark mode and a fully responsive layout (sidebar on desktop, bottom tabs on phones).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router, Recharts, Vite, plain CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens, bcryptjs, cookie-parser |
| Validation | zod (backend), custom checks (frontend) |
| Security | helmet, express-rate-limit on auth routes, httpOnly cookies |

## Project structure

```
fintrack/
├── client/                 React app (Vite)
│   └── src/
│       ├── pages/          Dashboard, Transactions, Budgets, Goals, Categories, Admin, Auth
│       ├── components/     Layout, Modal, ProgressBar, MonthPicker, Alert
│       ├── api.js          fetch wrapper for the REST API
│       └── AuthContext.jsx login state shared by all pages
├── server/                 Express REST API
│   └── src/
│       ├── models/         User, Category, Transaction, Budget, Goal (Mongoose schemas)
│       ├── controllers/    business logic for each resource
│       ├── routes/         URL to controller mapping
│       ├── middleware/     auth (protect, restrictTo), validate, errorHandler
│       ├── validators.js   all input rules (zod)
│       └── seed.js         demo data script
├── render.yaml             optional one-click Render blueprint
└── package.json            root scripts (build / start)
```

## Run it on your computer

You need **Node.js 18+** and a MongoDB database (local MongoDB, or a free MongoDB Atlas cluster).

```bash
# 1. install everything
npm run install:all

# 2. create the server settings file
cd server
cp .env.example .env        # Windows: copy .env.example .env
# open .env and set MONGO_URI and JWT_SECRET
cd ..

# 3. (optional) add demo data
npm run seed

# 4. start the backend (terminal 1)
npm run dev:server

# 5. start the frontend (terminal 2)
npm run dev:client
```

Open **http://localhost:5173**. The React dev server forwards `/api` calls to the Express server on port 5000.

To run it like production (one server for both): `npm run build` then `npm start`, and open http://localhost:5000
(set `MONGO_URI` and `JWT_SECRET` as environment variables or in `server/.env`).

### Admin account
Set `ADMIN_EMAIL` in `server/.env`. Registering with that email gives the account the `admin` role.

## REST API

All routes start with `/api`. Routes marked 🔒 need a login, 🛡️ need the admin role.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | create account (also creates default categories) |
| POST | `/auth/login` | log in, sets the cookie |
| POST | `/auth/logout` | clears the cookie |
| GET | `/auth/me` 🔒 | current user |
| GET | `/transactions` 🔒 | list with `search, type, category, from, to, sort, page, limit` |
| GET | `/transactions/export` 🔒 | download CSV (same filters) |
| POST | `/transactions` 🔒 | create |
| GET / PUT / DELETE | `/transactions/:id` 🔒 | read / update / delete one |
| GET / POST | `/categories` 🔒 | list / create |
| PUT / DELETE | `/categories/:id` 🔒 | rename (updates old data) / delete (blocked if in use) |
| GET | `/budgets?month=YYYY-MM` 🔒 | budgets with spent, percent and status |
| POST | `/budgets` 🔒 | create or update a budget (month + category) |
| DELETE | `/budgets/:id` 🔒 | delete |
| GET / POST | `/goals` 🔒 | list / create |
| PUT / DELETE | `/goals/:id` 🔒 | update / delete |
| POST | `/goals/:id/contribute` 🔒 | add savings |
| GET | `/analytics/summary?month=` 🔒 | income, expense, balance, savings rate, spending by category |
| GET | `/analytics/trend?months=6` 🔒 | income vs expense per month |
| GET | `/admin/stats` 🛡️ | platform totals |
| GET | `/admin/users` 🛡️ | all users |
| DELETE | `/admin/users/:id` 🛡️ | delete a user and their data |
| GET | `/health` | health check |

## Database design

| Collection | Main fields |
|---|---|
| `users` | name, email (unique), passwordHash, role (`user`/`admin`), currency |
| `categories` | user, name, type (`income`/`expense`), color. Unique per (user, name, type) |
| `transactions` | user, title, amount, type, category, date, paymentMethod, note |
| `budgets` | user, month (`YYYY-MM`), category, limit. Unique per (user, month, category) |
| `goals` | user, name, targetAmount, savedAmount, deadline |

Every record except `users` stores the owner's id, and every query filters by it, so users can only see their own data.

## Authentication flow

1. `POST /api/auth/login`: the server checks the password with bcrypt and signs a JWT containing the user id and role.
2. The token is sent back in an **httpOnly cookie**, so browser JavaScript cannot steal it.
3. For every protected request the `protect` middleware verifies the token and loads the user.
4. `restrictTo('admin')` checks the role for admin-only routes.
5. Logout clears the cookie.

## Deployment (Render + MongoDB Atlas)

1. Create a free MongoDB Atlas cluster, a database user, allow network access from anywhere, and copy the connection string.
2. Push this project to GitHub.
3. On Render create a **Web Service** from the repo with Build Command `npm run build` and Start Command `npm start`.
4. Add environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`.

Express serves the built React app, so the frontend and backend share one live link.
