# TU Hmawbi Fresher Welcome Voting

Voting web app and Telegram Mini App for the TU Hmawbi Fresher Welcome King & Queen ceremony.

Students open the app through Telegram (or a regular browser), pick one King and one Queen candidate, and confirm their vote using their Year, Major, Roll Number, and the passcode for their major. Each student and each Telegram account can only vote once.

## Stack

- Frontend: React 19, TypeScript, Tailwind CSS v4, Vite
- Backend: Express (`server.ts` / `server/app.ts`)
- Database: Supabase (PostgreSQL), with an automatic local JSON fallback (`data/store.json`) if Supabase keys are not set during local testing
- Bot & Auth: Telegram Bot API + HMAC-verified Telegram `initData`

## Project Layout

```
App.tsx                  Main client flow (welcome, ballot, verification, receipt, winner reveal)
candidatesConfig.ts      King (1-7) and Queen (1-7) candidate list
components/              UI views and the admin/committee dashboard
server/app.ts            Express API routes, Telegram bot webhook/polling, Supabase & local store logic
server.ts                Node server entry point (dev Vite middleware + production static server)
api/index.ts             Vercel serverless entry point
sql/                     Supabase schema setup and student import SQL scripts
public/images/           Candidate photos (1_king.jpg..7_king.jpg, 1_queen.jpg..7_queen.jpg) and logo.png
```

## Setup

1. Install packages:

```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in your values:

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_WEBAPP_URL=
TELEGRAM_WEBHOOK_SECRET=
ADMIN_TELEGRAM_ID=1909055711
COMMITTEE_TELEGRAM_IDS=5187002503,23424238
SESSION_SECRET=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
ENABLE_BOT_POLLING=false
```

Use the Supabase `service_role` (or `sb_secret_...`) key on the server, not the `anon` key. The tables lock down direct browser access via RLS so all reads and writes go through the Express API.

If `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are left empty, the server falls back to `data/store.json` locally.

3. Set up the database in Supabase:

Open the Supabase SQL Editor and run `sql/supabase_full_setup.sql`. To add students in bulk by major and year, edit and run `sql/add_students_by_year_major.sql`.

4. Update candidate details and photos:

- Replace `1_king.jpg` through `7_king.jpg`, `1_queen.jpg` through `7_queen.jpg`, and `logo.png` inside `public/images/`.
- Update candidate names, majors, and years in `candidatesConfig.ts`.

## Running Locally

```bash
npm run dev
```

The server runs on port `3000` (`http://localhost:3000`). If you want to test bot commands locally without setting a public webhook, set `ENABLE_BOT_POLLING=true` in `.env`.

## Production & Deployment

Build the frontend and start the server:

```bash
npm run build
npm start
```

Config files are included for Render (`render.yaml`) and Vercel (`vercel.json`). After deploying with HTTPS, open the app from the admin Telegram account, go to the Telegram Bot tab in the Admin Console, and register the webhook so `/start`, `/status`, `/rules`, vote receipts, and event notifications work.

## Roles

- **Admin (`ADMIN_TELEGRAM_ID`)**: Full access to results, student roster, major passcodes, voting schedule/lock, winner reveal, and bot broadcasts.
- **Committee (`COMMITTEE_TELEGRAM_IDS`)**: Read-only access to overall voting totals and live King/Queen standings.
- **Students**: Can browse candidates, verify their student record (`CEIT`, `Civil`, `Archi`, `EP`, `EC`, `Mech`, `MC`), and cast one vote.
