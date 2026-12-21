# hedge

Prop-desk dashboard for CIS Holdings: the daily multi-pilot **SOP evaluation log**, user management with **email invites**, and the **MetaTrader accounts** the desk sets up for each pilot.

| Service | Path | Stack | Runs on | Port |
| --- | --- | --- | --- | --- |
| web | `apps/web` | Next.js 16 (App Router, Zustand, Tailwind 4) | Vercel | 3000 |
| api | `apps/api` | Express 5, Postgres | Cratbox server | 8080 |
| shared | `packages/shared` | API DTO types + pure scoring logic | – | – |
| db | `packages/db` | Postgres pool, SQL migrations, repositories | – | – |
| infra | `packages/infra` | Mailer port (smtp / console / fake) | – | – |

## Who sees what

- **Everyone** signs in with email + password. Nobody signs up: an admin invites them, they follow the emailed link and set a password.
- **Admins** see the whole desk: compliance overview, every pilot's dashboard, the evaluation log (log a session, or a whole day with the day sheet), the SOP checklist (add/rename/reorder/disable rules), users & invites, and every MetaTrader account.
- **Pilots** see only their own compliance, sessions and MetaTrader accounts (and can reveal their account password).

The browser only talks to the web app; `/api/*` is forwarded to Express by `apps/web/src/app/api/[...path]/route.ts`, so the session cookie stays first-party.

## Develop (without Docker)

Needs Node 24+ and Postgres.

```sh
npm run setup                                  # install + build packages, install apps
cp apps/api/.env.example apps/api/.env         # set DATABASE_URL and ENCRYPTION_KEY (openssl rand -base64 32)
cp apps/web/.env.example apps/web/.env         # API_URL=http://localhost:8080
cd apps/api
npm run migrate
ADMIN_EMAIL=you@firm.com ADMIN_PASSWORD='…' npm run create-admin
npm run seed:demo                              # optional: the October 2026 log (13 rules, 4 pilots, 88 sessions)
npm run dev                                    # API on :8080
cd ../web && npm run dev                       # web on :3000
```

Without `SMTP_URL`, invite emails are printed in the API log and the admin also gets the link in the UI to share by hand.

After changing anything in `packages/`, rebuild it (`npm run build` in that package, or `npm run setup`).

## Develop (Docker)

```sh
cp .env.example .env    # set ENCRYPTION_KEY
docker compose up --build
docker compose exec api node dist/src/scripts/create-admin.js   # with ADMIN_EMAIL / ADMIN_PASSWORD set
```

## Test

```sh
cd packages/shared && npm test     # scoring logic
cd apps/api && npm test            # API; flow tests need TEST_DATABASE_URL (a throwaway DB, wiped each run) in apps/api/.env.test
```

## Ship

```sh
cratbox push -m "describe the change"   # secret scan, commit, push — the push deploys
cratbox logs                              # latest deployment's log
cratbox fix                               # guided fix for a failed deploy
```

Production needs a Postgres database, and the API's migrator (`node dist/src/scripts/migrate.js`, same image) must run before the API starts. Secrets never go in git: set them in the Cratbox console.
