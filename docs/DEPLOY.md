# Setting up your own copy

This guide is for an agency that wants its own EMS Fleet site, and it assumes no earlier Cloudflare or GitHub experience. You do it once, in about an hour. After that, every change merged to the `main` branch of your copy deploys itself.

Want to look first? The [live demo](https://johnpcass1.github.io/ems-fleet/) runs in your browser with no setup.

## Will it cost anything?

Designed to run on the **free plan**. Figures below were read from Cloudflare's documentation on the day this guide was written. Cloudflare can change them, so check the links before relying on them.

| Service | Free allowance | What EMS Fleet uses |
| --- | --- | --- |
| Workers requests | 100,000 per day | The browser checks for changes every 20 s while a page is open (15 s on Dispatch), slowing down when idle. 100 people with a tab open all day is well under the limit. |
| Workers CPU time | 10 ms per request (and per cron run) | Password hashing is tuned to fit (20,000 rounds, about 3 ms). Backups are cut into small steps. |
| D1 rows read / written | 5 million read, 100,000 written per day | Sync reads only changed rows. A busy day writes a few thousand rows. |
| D1 storage | 5 GB total, 500 MB per database | A fleet this size is a few megabytes. |
| D1 queries per request | 50 | Business actions use one batch (counted as one query). |
| D1 Time Travel (point-in-time restore) | 7 days on the free plan | See [RESTORE.md](RESTORE.md). |
| R2 storage and operations | 10 GB, 1 million writes, 10 million reads per month | Nothing while uploads are locked off (`UPLOADS_ALLOWED`, below). When allowed, photos are shrunk to 1600 px in the browser before upload. Egress (downloads) is free. |
| Cron triggers | 5 per account | Uses 1 (the nightly backup). |

Sources:
- Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- D1 Time Travel: https://developers.cloudflare.com/d1/reference/time-travel/
- R2 pricing: https://developers.cloudflare.com/r2/pricing/

If the free daily request limit is ever reached, the site stops answering until the next day. The paid Workers plan (about US$5 per month at the time of writing) removes that worry and gives longer time limits and 30 days of Time Travel.

## Before you start

You need:

- **A Cloudflare account** (free): sign up at https://dash.cloudflare.com/sign-up.
- **A GitHub account** (free): sign up at https://github.com/signup.
- **A computer** (Windows, Mac or Linux) with **Node.js 22 or newer**. Download the "LTS" installer from https://nodejs.org and run it. To check it worked, open a terminal (Mac: the *Terminal* app; Windows: *PowerShell*) and type `node --version`; it should print `v22` or higher.
- **Git**, to download the code: on a Mac it comes with the developer tools (typing `git --version` in Terminal offers to install them); on Windows, install it from https://git-scm.com/download/win. If you'd rather click than type, [GitHub Desktop](https://desktop.github.com) does the same job.

Every command below is typed in the terminal, inside the folder that holds the code.

## One-time setup

1. **Make your own copy of the code.** On https://github.com/johnpcass1/ems-fleet press **Fork**, then **Create fork**. You now have `https://github.com/<you>/ems-fleet`. Download it to your computer and install what it needs:
   ```bash
   git clone https://github.com/<you>/ems-fleet.git
   cd ems-fleet
   npm install
   ```
2. **Give it your own names.** Open `wrangler.jsonc` in any text editor. It is set up for the project's own deployment, so change these to your own, using small letters and hyphens (for example `city-ems-fleet`):
   - `"name"` (the name of your site on Cloudflare), at the top and inside `env.staging`
   - `"database_name"` and `"bucket_name"`, at the top and inside `env.staging` (keep the `-staging` and `-files` endings)
   - `MAIL_FROM` can wait until you set up email.

   Also leave `"UPLOADS_ALLOWED": "false"` for now: it keeps photo and PDF uploads switched off, so nothing is stored in Cloudflare R2 and nothing can be charged. You can allow uploads later by changing it to `"true"` and deploying again.
3. **Log in to Cloudflare from your computer.** This opens a browser window; press **Allow**.
   ```bash
   npx wrangler login
   ```
4. **Create the file storage bucket**, using the `bucket_name` you chose:
   ```bash
   npx wrangler r2 bucket create city-ems-fleet-files
   ```
   (R2 asks for a payment card even on the free plan. You are not charged inside the free allowance, and with uploads locked off nothing is stored.)
5. **Create the database**, using the `database_name` you chose. It prints a `database_id`: copy it into `wrangler.jsonc`, replacing the one in the top-level `d1_databases` block.
   ```bash
   npx wrangler d1 create city-ems-fleet
   ```
6. **Create the tables:**
   ```bash
   npm run db:migrate:remote
   ```
7. **Deploy:**
   ```bash
   npm run deploy
   ```
   It prints your site's address, like `https://city-ems-fleet.<your-name>.workers.dev`. Put that address in `APP_URL` in `wrangler.jsonc` and run `npm run deploy` again. (`APP_URL` is used for a security check and, if you set up email, for the links in emails.)
8. **Create the first administrator** (this writes to the live database):
   ```bash
   npm run create-admin -- --email you@example.org --name "Your Name" --remote
   ```
   It prints a temporary password once. Open the site, sign in with Agency ID **`GEMA`**, your email and that password, and choose your own password. You are a **system administrator of the home agency**, so you can do everything, including backups and adding more agencies. (Or add `--password-prompt` to type a password at a hidden prompt, or `--invite` to get a set-password link.)

   **About the Agency ID.** Every new site starts with one agency whose ID is `GEMA`, after the Guyana service this software was first built for. Rename it to your agency's name in **Admin > Agencies** (the name is what people see on screen); the ID people type at sign-in stays `GEMA` for now. Choosing your own first Agency ID is a planned improvement. If your organisation runs several services, add each one as its own agency on the same screen.
9. **Set up your agency** in the app: in **Setup** add your stations (bases), PM programs and settings (currency, approval threshold), then add vehicles, then add people under **Users**. For each person you choose a password and hand it to them yourself; they can change it any time with the **Password** button. To let people choose their own passwords by email and reset forgotten ones, set up email (next section).

### Optional: email for account setup and password reset

Once the app is live you can add email invites and a "Forgot password?" link. It needs a domain you control and a free Resend account, and takes about half an hour. Follow [EMAIL.md](EMAIL.md). Until then everything works with passwords chosen by an administrator.

### Optional: your own address

In the Cloudflare dashboard, open the Worker, then Settings, then Domains and Routes, and add a custom domain. Update `APP_URL` to match.

## Automatic deploys from GitHub

`.github/workflows/deploy.yml` runs the tests, applies database changes, then deploys:

- push to `main` goes to production
- push to `staging` goes to the staging copy (its own database and bucket, for trying changes)

Add two repository secrets (GitHub: Settings, Secrets and variables, Actions):

- `CLOUDFLARE_ACCOUNT_ID`: shown in the Cloudflare dashboard sidebar.
- `CLOUDFLARE_API_TOKEN`: create at My Profile, API Tokens, "Create Token". Give it only these permissions: Account / Workers Scripts: Edit, Account / D1: Edit, Account / Workers R2 Storage: Edit. Limit it to your one account.

Then save your edits to `wrangler.jsonc` on GitHub (in GitHub Desktop: **Commit to main**, then **Push origin**; or from the terminal: `git commit -am "My settings" && git push`). From now on every change merged to `main` tests itself and goes live.

`.github/workflows/demo.yml` also publishes a demo-only copy of the site to GitHub Pages. It is harmless to keep (it never touches Cloudflare); to use it, set Settings > Pages > Source to **GitHub Actions**, or delete the file if you don't want a public demo.

### Checking a change before it goes live

Every pull request to `main` runs the tests first; GitHub shows a green tick or a red cross on the pull request before you merge. Nothing goes live until you merge.

Once the staging copy below is set up, each pull request is also published to the staging copy (its own database and files, never the live ones), so you can click through the change first. The address is shown in the run's summary on the **Actions** tab.

### Staging copy (optional)

```bash
npx wrangler r2 bucket create city-ems-fleet-files-staging   # your staging bucket_name
npx wrangler d1 create city-ems-fleet-staging                # copy the id into env.staging in wrangler.jsonc
npm run db:migrate:staging
npm run deploy:staging
npm run create-admin -- --email you@example.org --name "Your Name" --remote --env staging
```

## Updating the database later

**System administrators replace the super user; bus checks removed (no migration).** Nothing to do in the database. `SUPERUSER_AGENCY` is now called `HOME_AGENCY` (the old name still works) and a new variable `UPLOADS_ALLOWED` must be `"true"` before uploads can be turned on; both are in `wrangler.jsonc`. The `SUPERUSER_EMAILS` secret is no longer used: every system administrator of the home agency now has what the super user had, so check who has that role before deploying, then delete the secret in the Cloudflare dashboard (Workers & Pages > the Worker > Settings > Variables and Secrets) if you like. Bus check tables from release 0006 stay in the database unused.

**Release 0006 (`migrations/0006_bus_checks.sql`) added bus checks** (since removed). It added two tables and three columns on `issues`; they stay, unused.

**Release 0005 (`migrations/0005_agencies.sql`) adds agencies.** It adds one table and an `agency_id` column (default `GEMA`) to every agency-owned table, renames the settings record `main` to `GEMA`, and swaps some indexes for per-agency ones. Existing data becomes the `GEMA` agency and nothing is copied or rebuilt, so it is quick and safe on a database with data. Apply it **before or together with** the code (the GitHub workflow does: it migrates, then deploys). It cannot be undone by deploying the old code: the old code would not find the settings record (saved settings, role changes and the uploads switch would look reset) and knows nothing about agencies, so roll forward rather than back. Take a backup first (Users > Backups > Back up now) and, if you like, note the Time Travel time.

It also added the variable that names the home agency (now `HOME_AGENCY`, set to `GEMA`). After deploying, people sign in with Agency ID `GEMA`; tell them, since the login page now has an extra box. A browser tab that was open during the deploy shows "Wrong Agency ID, email or password" until it is reloaded.


Release 0003 (`migrations/0003_user_permissions.sql`) adds one column to `users` for per-person permissions. The GitHub workflow applies it on deploy. If you deploy from Terminal, run `npm run db:migrate:remote` (and `npm run db:migrate:staging` for staging) before `npm run deploy`. 


Database changes are numbered files in `migrations/`. They are applied automatically by the GitHub workflow and never edited after release; a change is always a new file.

## Checking that it works

- `https://<your address>/api/health` shows `{"ok":true}`.
- After the first night (the backup runs around 07:00 UTC; change the time in `triggers` in `wrangler.jsonc`), sign in as a system administrator of the home agency, open **Users**, and look at the Backups panel. You can also press **Back up now**.
