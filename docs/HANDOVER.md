# Hand-over notes

For whoever looks after this fleet system next. It serves one or more agencies; in this repository's own deployment the first (home) agency is GEMA, Guyana's national EMS. Anything below that says "the site" means all agencies together, and "the agency" means one organisation's own records.

## Who can do what

- **System administrators.** A system administrator has every permission in their own agency, whatever any role or personal change says, and can add, edit, deactivate and promote other people, including other system administrators. Nobody changes their own role or permissions.
- **Site administrators.** The system administrators of the **home agency** (`HOME_AGENCY` in `wrangler.jsonc`, default `GEMA`; the old name `SUPERUSER_AGENCY` still works) also look after the whole site: the **Agencies** screen, **Backups** and **Features**. These three cover every agency (a backup holds everyone's data), which is why another agency's system administrators do not get them. There is no separate "super user" any more and no `SUPERUSER_EMAILS` secret; if one is still set in Cloudflare it is ignored and can be deleted.
- **Features (site administrators only).** Setup > **Features** shows a **Photo and PDF uploads** switch. It is **off by default**. While off, every upload button (Report a problem, problem and work order Attachments) stays on screen but disabled with the note "Photo and PDF uploads are turned off for now.", and the server refuses uploads for everyone with `403 uploads_disabled`. Existing files can still be opened, and fleet managers and system administrators can still remove them. The switch is **per agency** (under `features.uploads` in that agency's settings record); to change it for another agency use **Open** on the Agencies screen first. When it is on, only people with the **Upload photos and PDFs** permission can upload.
- **Uploads lock (deploy setting).** `UPLOADS_ALLOWED` in `wrangler.jsonc` (top level and `env.staging`) must be `"true"` before uploads can be turned on at all. Anything else locks them off for everyone, whatever the switch says: the Features panel shows the switch greyed out with a note, `PUT /api/features` refuses to turn it on (`400 uploads_locked`), and uploads are refused, so nothing is ever stored in R2. It is `"false"` in this repository. To allow uploads, change it to `"true"` and deploy, then turn on the switch.
- **Who can do what.**

  | | Fleet manager | System administrator (any agency) | System administrator of the home agency |
  | --- | --- | --- | --- |
  | Add people, set roles, passwords, deactivate | Base supervisor and below | Everyone in their agency except themselves | Everyone in their agency except themselves |
  | Per-person permissions (Users > Permissions) | **No** (button hidden, API answers 403) | Everyone below system administrator | Everyone below system administrator |
  | Role permissions (Roles & permissions) | **No** (link hidden, API answers 403) | Every role below system administrator | Every role below system administrator |
  | Activity history | No | Yes (their agency) | Yes |
  | Backups panel, list, download, run | No | **No** | Yes |
  | Features (uploads switch) | No | No | Yes |
  | Agencies screen (add, rename, deactivate, open) | No (link hidden, API answers 403) | **No** | Yes |

  A system administrator always has every permission, so the system administrator column on Roles & permissions is view only and system administrators have no **Permissions** button. **Backups** cannot be granted to anyone by role or person (the server answers 400; a stray stored value is ignored). The nightly backup runs on a schedule and is unaffected.
- **Roles & permissions.** Admin > **Roles & permissions** (`#roles`, system administrators only) is a matrix: one row per permission (grouped: Units, Problems, Work orders, Parts and mechanics, Admin), one column per role. Columns you cannot edit are greyed and read-only. **Changed** marks a cell that differs from the built-in default (`PERM` in `src/shared/perm.ts`). Ticking boxes changes nothing until you press the one **Save changes** button at the top right of the page: unsaved boxes are highlighted, the header counts them, **Discard changes** puts them back, and the browser warns before you close or reload the tab with unsaved edits. **Save changes** saves every changed role together, all or nothing, after a confirmation that names the roles and how many people they affect. **Reset to default** (under each column) only fills in that role's built-in defaults; it too is kept by **Save changes**. On a phone a role picker shows one column at a time. Changes are stored in the settings record under `rolePerms` ({ role: { key: true/false } }, only differences from the defaults), written only by `PUT /api/roles/permissions` (several roles at once; the page uses this), `PUT /api/roles/:role/permissions` and `POST /api/roles/:role/reset` (audit-logged as `role.permissions` / `role.reset`, one row per changed role, with before and after). The ordinary **Save settings** can never change `rolePerms`, and neither can a crafted request. A change reaches everyone in the role within about 20 seconds with no new login. The order of precedence is: system administrator (always yes) > the person's own change > the role's change > the built-in default.
- **Per-person permissions.** Users screen > **Permissions** (system administrators only) opens one person's switches (grouped like the matrix). Each switch shows what the person can do now and where that comes from: **Role default**, **Role change** (set on Roles & permissions) or **Personal change** (marked **Changed**), with **Reset to role default** per switch and **Reset all to role default**. Only the differences from the person's role (default plus role change) are stored (`users.perm_overrides`, migration 0003). Changes reach that person's screen within about 20 seconds with no new login. Changing someone's role keeps their personal changes; they are then compared with the new role. Scoping still applies on top: a base supervisor or crew member's rights apply to the units at their bases (crew and others with no base set see every unit), and a mechanic only works on work orders assigned to them. **View reports** only hides the Reports screen; it does not hide data the person can already read.
- **Who can change whom.** A system administrator: everyone in their agency but themselves, other system administrators included. A fleet manager: base supervisors and every role below (accounts and roles only, not permissions). Nobody changes their own role or permissions. The same limits apply when adding people and choosing their role (only a system administrator can create a system administrator).
- **Users screen** (fleet manager and system administrator): add a person, change role or bases, set a password, deactivate; **Permissions** for system administrators. Only a system administrator can create or change system administrator accounts.
- **Adding a person.** Choose **Set a password now** (type one or press Generate, then hand it to them; they are not forced to change it, and the screen does not show it again) or, when email is set up, **Email an invite link** (they choose their own password; the list shows "Invited — not yet set up" until they do, with a **Resend invite** button). You can set a new password for anyone later with **Set password** (it logs them out everywhere). Everyone can change their own password with the **Password** button.
- **Email is optional.** Without it the Users screen says "Email isn't set up, so you choose people's passwords here." With it, people get **Forgot password?** on the login page and you get **Send reset link**. Setup, limits and what to do if it stops working: [EMAIL.md](EMAIL.md).
- **Locked out?** After 10 wrong passwords an account is locked for 15 minutes. A forgotten password is fixed with **Forgot password?** (if email is set up) or by an administrator with **Set password**.
- **Nobody can log in as administrator?** Create one from a computer that has this repository and is logged into Cloudflare: `npm run create-admin -- --email ... --name ... [--agency CODE] --remote` (the agency defaults to `GEMA` and must already exist) (add `--invite` for a set-password link, or `--password-prompt` to type a password at a hidden prompt).

## Agencies

An **agency** is one organisation using the site. Each has its own bases, vehicles, PM programs, parts, mechanics, work orders (numbered from WO-0001 in each agency), problems, people, role changes, settings, files and Activity history. Existing data from before agencies existed belongs to the first agency, `GEMA` (migration `0005_agencies.sql`).

**Signing in.** The login page asks for an **Agency ID**, then email and password. The Agency ID is not case sensitive, extra spaces are ignored, and the browser remembers the last one used. A wrong Agency ID, an unknown one, a deactivated agency, a wrong email and a wrong password all give the same message ("Wrong Agency ID, email or password."), so the page does not reveal which agencies exist. The lockout (10 wrong passwords, 15 minutes) counts per agency and email. The same email address can be an account in two agencies; they are separate accounts with separate passwords. Invite and reset emails name the agency and its Agency ID, and **Forgot password?** asks for the Agency ID too.

**How to add an agency** (system administrators of the home agency only):

1. Open **Admin > Agencies** (`#agencies`) and press **Add agency**.
2. Enter the **Agency ID** (2 to 20 characters: letters, numbers, hyphens; saved in capitals; cannot be changed later), the **name** (shown in the sidebar and page title), and the **first system administrator**: name, email and a password (type one, or **Generate**; same rules as the Users screen). The agency, its default settings, that administrator and the audit rows are all created in one step.
3. Give the administrator three things: the Agency ID, their email and the password. (They are not forced to change it, the same as an account added on the Users screen.)

**What the agency administrator does next.** Log in, then in **Setup** add the bases, the PM programs and the settings (approval threshold, PM "due soon" window), then add vehicles, then add people on **Users** (fleet managers, supervisors, mechanics, crew, dispatchers). A new agency starts completely empty (no sample data), and the screens say what to do first. If email is set up (see [EMAIL.md](EMAIL.md)) they can invite people by email.

**Other things you can do on the Agencies screen.** The list shows each agency's ID, name, state, active users, vehicles (not counting decommissioned ones) and created date. **Rename** changes the name only. **Deactivate** stops everyone in that agency from logging in and ends all their sessions at once; nothing is deleted, and **Reactivate** undoes it. The home agency cannot be deactivated. **Open** switches *your own session* into that agency so you can help its people: a banner says "Viewing <name> (<CODE>) as a site administrator" with a **Back to <home agency>** button, you see and change that agency's data, and every change is recorded in that agency's Activity history under your email. Other people's sessions are not affected, and a new login starts in your home agency again.

**How separation is enforced** (all on the server; the browser is not trusted):

- Every agency-owned table has an `agency_id` column. Every SELECT filters on it, every INSERT sets it and every UPDATE and DELETE adds `AND agency_id = ?`. An id from another agency therefore behaves exactly like an id that does not exist (404 or 400).
- `requireAuth` in `src/worker/auth.ts` decides which agency a request belongs to, from the session and the user's row, never from anything the browser sends. Only a site administrator's session (a system administrator of the home agency) can act in another agency, and only an active one. Everything after it reads `actor.agencyId`.
- Writes go through `Tx` (`src/worker/db.ts`), which carries the agency, stamps it on audit and tombstone rows, and refuses to exist without one. `agencyRow` and `inAgency` (same file) check that an id belongs to the agency before anything uses it.
- Reads for the screens go through `loadDocs` / `loadDoc` (`src/worker/docs.ts`) and `syncSince` (`src/worker/sync.ts`), which always add the agency filter. Activity history and its CSV filter in `fetchRows` (`src/worker/activity.ts`). Files are stored under `attachments/<AGENCY>/<id>` for new uploads, and downloads check the attachment row's agency, not the key.
- The test file `test/api/agencies.test.ts` builds two agencies and checks both directions: lists, sync, history, CSV, settings, roles, and every endpoint that takes an id. When you add an endpoint that takes an id, add it to the list in that file. The rule for new code is in [SECURITY.md](SECURITY.md), *Tenant isolation*.
- Not per agency, on purpose: the change counter (`counter`), the forgot-password throttle (`auth_throttle`) and the backup records. The nightly backup is **one file for the whole database** (all agencies) and only system administrators of the home agency can see or download it; see [RESTORE.md](RESTORE.md).

## Routine care

| Task | How often | How |
| --- | --- | --- |
| Check that the nightly backup ran | Weekly | Users screen, Backups panel (system administrators of the home agency) |
| Download a backup and keep it somewhere else | Monthly | Same panel, Download |
| Review sample data | Once | Setup screen, **Remove sample data**, if any was loaded |
| Review automatic update pull requests | Weekly (Mondays) | GitHub, **Pull requests**: Dependabot opens them; merge when the checks are green. Security fixes can arrive any day |

### Activity history (who changed what, and when)

Every change a person makes, and every sign-in, is recorded in the `audit_log` table (who, when, what, before and after). **System administrators** read it in the app at **Admin > Activity history** (`#activity`); nobody else sees the link, and the API answers 403 to everyone else (the rule is `isSiteAdmin || role === 'system_admin'`, in `src/worker/index.ts`).

- **What you see.** Newest first, grouped by day (Guyana time), 50 at a time with **Load more**. Each row: time, person (their *current* name and role; deactivated people are marked), and a plain-English sentence ("Moved GEMA-03 from HQ to Linden", "Changed Jane Doe's role from Crew to Base supervisor", "Failed sign-in for jdoe@example.org"). Unit, work order and person names are links. **What changed** on a row shows the fields that differ, before and after (dates as DD/MM/YYYY, G$ amounts, base names, role labels, yes/no).
- **Filters.** Search (action, item id, person name or email, unit name, work order number), Person, Type, From/To dates (Guyana calendar days). Types: Vehicles, Problems, Work orders, Preventive maintenance, Parts & mechanics, People & permissions, Settings & features, Sign-ins (includes password changes and resets), Backups. **Export CSV** downloads the current filtered view (newest 5,000 rows; the screen says when the limit was hit; narrow the dates for the rest).
- **Shortcuts.** Users > **View activity** opens it for one person; a unit's History tab has **View activity for this unit**.
- **What is recorded.** Every write in the app (units, readings, problems, work orders and their lines, parts, mechanics, bases, PM programs, settings, features, roles and permissions, users, files, backups, sample-data removal) and sign-ins: `auth.login`, `auth.logout`, `auth.login_failed` (the email address that was tried, and the account if it exists; **never the password**; text that is not an email address is not kept at all), `auth.locked` (written once, by the 10th wrong password), `auth.change_password`, `auth.set_password`, `auth.forgot_password`. Attempts made while an account is already locked are not logged (they would only fill the table).
- **Where the code is.** One table maps actions to Types and one function describes each action in `src/shared/activity.ts` (unit tested); the query side is `src/worker/activity.ts`; the screen is `src/client/activity-ui.ts`. **Adding a new kind of audited change:** call `tx.audit('thing.verb', 'thing', id, before, after)`, then add a prefix to `CATEGORY_RULES` and a sentence to `DESCRIBE` in `src/shared/activity.ts`. Until you do, the row shows as "Other" with a generic sentence ("Updated ...") and is still found by search. The unit test lists every action the Worker writes and fails if one has no Type.
- **Size.** Rows are small (one per write); a year of normal use is tens of thousands of rows. Migration `0004_activity_indexes.sql` adds the indexes the screen needs (person, item, date). There is no automatic clean-up; the nightly backup includes the table.

## Bus checks (removed)

The start-of-shift bus check was removed. Its tables (`bus_check_lists`, `bus_checks`, migrations `0006` and `0007`) are left in the database unused, so nothing was deleted, and they are still in the nightly backup. Equipment shortages it recorded (`issues` rows with `source = 'bus_check'`) stay hidden from the Problems page, work orders and unit status, as before. Old bus check entries in Activity history still read as sentences.

## Demo

**Try the demo** on the login page opens the app on a made-up New York City agency, *Five Boroughs Public Safety (demo)*, with ambulances, supervisor SUVs, a fire engine and a patrol car (`src/shared/sample.ts`, the same data as `npm run seed:demo`), with no account. A demo-only copy of the site is also published to GitHub Pages by `.github/workflows/demo.yml` (see *Public demo* below).

- **How it works.** The real API (`src/worker`) runs inside the visitor's browser tab against an in-memory SQLite database ([sql.js](https://github.com/sql-js/sql.js), SQLite compiled to WebAssembly) built from `migrations/` and the sample data. While the demo is open, every request the screens make goes to that copy instead of to the server (`setTransport` in `src/client/api.ts`). So every rule and permission behaves exactly as it does for real, the demo never reads or changes real data, and closing or reloading the page throws everything away. There is nothing to reset and nothing to clean up.
- **People.** One demo person per role, picked from the menu at the top right (`DEMO_PEOPLE` in `src/demo/server.ts`): Andrea Singh (system administrator), Marcus Thomas (fleet manager, the starting person), Kavita Ramdass (base supervisor for Manhattan HQ and Brooklyn), Devon Charles (mechanic at Queens Truck & Diesel), Shanice Williams (crew at Manhattan HQ), Ravi Persaud (dispatcher) and Joanne Baptiste (viewer). Switching keeps the same page when the new person may see it. The demo's system administrator is not a site administrator, so agencies, backups and features are out of reach.
- **Left out on purpose.** Photo and PDF uploads stay off and the switch cannot be reached (the upload buttons say "not available in the demo"); backups, agencies, removing the sample data, signing in with a password, changing passwords and email links are refused with a short message (`BLOCKED` in `src/demo/server.ts`). Log out becomes **Exit demo**.
- **Cost.** The demo engine (about 410 KB compressed) is a separate download that only happens when someone clicks **Try the demo**; people who log in normally never load it. The demo makes no requests to the Worker, so it does not use the free plan's daily allowance.
- **Security header.** Running WebAssembly needs `'wasm-unsafe-eval'` in the page's `script-src` (`public/_headers`). That allows compiling WebAssembly only; JavaScript `eval` and inline scripts are still blocked.
- **When the database changes.** New migrations are picked up automatically. If a migration needs data the sample does not have, update `src/shared/sample.ts` (or `src/demo/server.ts`). `test/unit/demo.test.ts` starts the demo, signs in as every person and checks the refusals.

### Public demo

`.github/workflows/demo.yml` builds a demo-only copy of the site (`npm run build:demo`, Vite mode `demo`) and publishes it to GitHub Pages on every push to `main`: https://johnpcass1.github.io/ems-fleet/. In that build the page opens straight into the demo, there is no login page and no server, and **Exit demo** becomes **Restart demo**. It costs nothing and is separate from the live Cloudflare site. GitHub Pages must be set to *GitHub Actions* as its source (Settings > Pages).

## Where things live

- Business rules (what a status change or work order action does): `src/worker/rules.ts`
- Agencies: `src/worker/agencies.ts` (add, rename, deactivate, open, back), `migrations/0005_agencies.sql`, screen `src/client/agencies-ui.ts`
- Who is allowed to do what: `src/shared/perm.ts` (defaults and the effective-permission rule); role changes: `src/worker/roles.ts`, `src/client/roles-ui.ts`
- PM due dates, availability, costs: `src/shared/pure.ts` (covered by unit tests)
- Screens: `src/client/views-*.ts`; forms and buttons: `src/client/ui.ts`
- Activity history (audit log screen): `src/shared/activity.ts`, `src/worker/activity.ts`, `src/client/activity-ui.ts`
- Database tables: `migrations/`
- Demo: `src/demo/server.ts` (people, refusals, seeding), `src/demo/d1.ts` (the in-browser stand-in for D1), `src/client/demo.ts` (button, top-right menu, banner), `test/unit/demo.test.ts`

## Choices worth knowing

- **Sample data** is marked in the database (`sample = 1`) so it can be removed in one step without touching real records.
- **Settings** are one record per agency (its id is the agency code; the first agency's record was `main` before migration 0005). They hold the approval threshold (work orders over this need a fleet manager), the PM "due soon" window and the comeback window.
- **Password hashing** is set to 20,000 rounds to fit the free plan. See [SECURITY.md](SECURITY.md). If the account is upgraded to a paid plan, raise `PBKDF2_ITERATIONS` in `wrangler.jsonc` to 100000 or more; existing passwords are upgraded automatically at each person's next login.
- **Restoring** is in [RESTORE.md](RESTORE.md).

## Possible later additions

Not built, and not needed to run the program today:

- **Email alerts**, for example when a critical problem is reported. The hook already exists: `notifyIssueReported` in `src/worker/notify.ts` is called whenever a problem is reported and currently does nothing; sending support already exists in `src/worker/mail.ts`.
- **A daily PM summary email** to fleet managers (what is overdue or due soon).
- **Miles** as well as kilometres, and a **time zone per agency** (dates are currently worked out in Guyana time, UTC-4, in `src/shared/pure.ts`).
- **Starter PM programs** for other kinds of vehicle (fire apparatus, patrol cars, support vehicles).
- Fuel logging, GPS or telematics, offline use on tablets.
- Single sign-on, for agencies that have an identity provider.
