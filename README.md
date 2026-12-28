# EMS Fleet

Free, open-source fleet maintenance and readiness software for ambulances, fire apparatus, police cars and every other public-safety vehicle.

**[Try the live demo →](https://johnpcass1.github.io/ems-fleet/)** No account needed. It runs entirely in your browser on a made-up New York City fleet, and you can switch between every type of user.

![The status board in the demo: units grouped by station, with status, next preventive maintenance and open problems](docs/screenshots/w1280-light-30-demo-board.png)

## Why this exists

Commercial fleet maintenance software is priced and built for well-funded agencies in high-income countries. Many EMS, fire and police services in low- and middle-income countries, and under-resourced services anywhere, can't pay those licence fees. They track maintenance, repairs and vehicle readiness on paper or in spreadsheets, if at all. When an ambulance or engine is out of service for maintenance that could have been planned, people wait longer for help.

EMS Fleet closes that gap. Any agency can run a modern, secure system that it owns outright:

- **Free to use and adapt.** MIT licensed, with no licence fees, per-user charges or vendor lock-in.
- **Cheap to run.** It runs on Cloudflare and is sized to fit Cloudflare's free plan for a fleet of about 20 to 50 vehicles and 50 to 100 users. See [docs/DEPLOY.md](docs/DEPLOY.md).
- **Works on the phones crews already carry.** It's a website, so there's nothing to install, and every screen works at phone size.
- **The agency owns its data.** Each agency hosts its own copy, with nightly backups it controls.

## Who it's for

National and regional EMS authorities, ministries of health, fire departments, police services, municipal and volunteer ambulance services, and NGOs that run emergency vehicle fleets, especially where commercial software isn't affordable. It was first built for Guyana's national ambulance service. Nothing in it is specific to one country or one kind of vehicle: each agency sets its own stations, vehicles and vehicle types, maintenance schedules, roles and currency.

## What it does

- **Fleet status:** which units are in service, limited, in reserve or out (for service, repairs, parts or an accident), with a Dispatch screen and wall display showing only what's available
- **Preventive maintenance:** what's due or overdue, by engine hours, days or distance, with a program per type of vehicle
- **Problems, work orders and repairs:** crews report problems from their phones, which become work orders with approvals, parts, labour and costs
- **Parts and mechanics:** stock levels, reorder points and the outside shops you use
- **Reports:** downtime, work order backlog, spending by vehicle, system and mechanic, parts usage and replacement candidates, each exportable as CSV
- **People and permissions:** seven roles with adjustable permissions, a full activity history, and several agencies on one site, kept completely separate

**Not included on purpose:** fuel tracking, GPS, email or text *alerts* (email for account setup and password reset is optional: see [docs/EMAIL.md](docs/EMAIL.md)) and offline mode. See [docs/HANDOVER.md](docs/HANDOVER.md) for ideas that could be added later.

| | |
| --- | --- |
| ![A unit's detail page on a phone](docs/screenshots/w390-light-07-vehicle.png) | ![The Dispatch screen showing available units by station](docs/screenshots/w1280-light-05-dispatch.png) |

## Using it for your agency

1. **[Try the demo](https://johnpcass1.github.io/ems-fleet/)** to see whether it fits how your service works.
2. Follow **[docs/DEPLOY.md](docs/DEPLOY.md)** to set up your own copy on a free Cloudflare account. It's written for someone who has never used Cloudflare or GitHub before and takes about an hour.
3. Read [docs/HANDOVER.md](docs/HANDOVER.md) for running it day to day, and [docs/SECURITY.md](docs/SECURITY.md) for how accounts and data are protected.

## Who can do what

| Role | What they can do |
| --- | --- |
| System administrator | Everything in their agency, including managing other system administrators. System administrators of the home agency also manage agencies, backups and features for the whole site |
| Fleet manager | Whole fleet: units, status, work orders and approvals, parts, setup, users |
| Base supervisor | Their own stations: status, moving units, work orders, parts, reports |
| Mechanic | Work orders assigned to them; log hours and report problems |
| Crew | Report problems and log hours for their stations |
| Dispatcher | The Dispatch screen only (which units are available), no costs or notes |
| Viewer | Read only |

Roles are a starting point: system administrators can change what each role, or one person, can do. Every rule is enforced by the server, not just hidden in the screen. There is no public sign-up: an administrator creates each account. **Photo and PDF uploads** are off until a site administrator turns them on, and a deploy setting (`UPLOADS_ALLOWED`) can lock them off so nothing is ever stored. Details: [docs/HANDOVER.md](docs/HANDOVER.md).

## Contributing

Issues and pull requests are welcome, especially from people who run or support emergency vehicle fleets in low-resource settings. Bug reports, ideas and notes on what does or doesn't fit how your service works are all useful, and so are maintenance schedules, checklists and translations, not only code.

## Quick start on your own computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev                                  # builds the site, creates a local database, starts it on http://localhost:8787
npm run seed:demo                            # (optional) loads the demo fleet, in another terminal
npm run create-admin -- --email you@example.org --name "Your Name"
```

The last command prints a temporary password. Open http://localhost:8787, log in with Agency ID `GEMA` (the first agency's ID; see [docs/DEPLOY.md](docs/DEPLOY.md) to use your own), your email and that password, and choose your own password.

Nothing in this project talks to Cloudflare until you deploy it yourself. The local database lives in the `.wrangler` folder and can be deleted at any time.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Build and run locally with a local database and file store |
| `npm test` | Unit tests and API tests with a real local database |
| `npm run build` | Type-check everything and build the website into `dist/` |
| `npm run build:demo` | Build the demo-only site (no server) into `dist-demo/`; GitHub publishes it to Pages from `main` |
| `npm run e2e` | Browser walk-through at phone and desktop sizes, light and dark, saving screenshots to `docs/screenshots/` |
| `npm run deploy` / `deploy:staging` | Build and deploy to Cloudflare (see DEPLOY.md) |
| `npm run db:migrate` | Apply database changes locally (`:remote` and `:staging` for Cloudflare) |
| `npm run seed:demo` | Load the demo fleet (marked as sample data, removable in one click) |
| `npm run create-admin -- --email ... --name ... [--agency CODE] [--password-prompt \| --invite] [--remote]` | Create a system administrator in an agency (default `GEMA`), with a temporary password, a hidden password prompt, or a set-password link |

## How it is built

```
src/shared/   Rules used by both the browser and the server (PM due dates, availability, permissions, costs)
src/worker/   The API (Hono on Cloudflare Workers): login, data sync, business rules, agencies, files, backups, nightly cron
src/client/   The website (Vite + TypeScript, no framework)
src/demo/     The demo: the real API running in the browser on an in-memory SQLite database
migrations/   Database tables (Cloudflare D1 / SQLite)
scripts/      create-admin, seed, import, local dev, browser tests
test/         Unit and API tests
docs/         Deploy, hand-over, security, email and restore guides
```

The browser asks `GET /api/sync?since=<cursor>` about every 20 seconds (15 on the Dispatch screen) and whenever the window gets focus again, and the server returns only what changed. Every change goes through an action endpoint (for example "start this work order") where the server checks the person's permissions, validates the input, applies all related changes in one database batch, and writes an audit log row.

## License

EMS Fleet is open source under the [MIT License](LICENSE). Any agency, ministry or developer may use, change and host it, as long as the copyright notice is kept.
