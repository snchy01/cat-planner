# CAT 99.9 Arena

A study tracker with real accounts and a Postgres database. It records every session (section, minutes, topic, hour of day), every mock with its date and percentiles, every missed question, daily notes, plan progress and syllabus ticks. Nothing is overwritten, so years of history stay queryable. The Stats tab is computed by SQL on the server: totals, streaks, a year heatmap, hours by month, time of day, and every topic with the date you last studied it.

## Put it online (about 10 minutes)

1. Create a free GitHub account and a new empty repository. Upload every file from this folder (keep the `api` folder).
2. Create a free account at vercel.com, choose Add New, Project, import that repository, and press Deploy.
3. In the Vercel project open Storage, then Create Database, pick Neon (Postgres), and connect it to the project. This adds `DATABASE_URL` automatically.
4. Open Settings, Environment Variables, add `AUTH_SECRET` with a long random value (on a computer run `openssl rand -hex 32`, or mash 40 random characters). Save.
5. Open Deployments and Redeploy so the new settings apply.
6. Open your site, tap Create account, and sign in. The tables are created on first use.

## Make it a habit (this is what makes it usable)

- Phone: iPhone, Safari, Share, Add to Home Screen. Android, Chrome menu, Install app. It then opens like an app.
- Every study session: open the app, pick the topic, tap the section, study, tap Finish. Two taps to log, and the topic is saved with its date.
- Every evening: write the one-line note under "What I did today".
- Every Sunday: check Stats, then Plan for the next week.
- Every mock: add it in Mocks the same day, with the percentiles from the result page.
- Every month: Account, Download my data. Keep the file in your email or Drive as a backup copy.

## How your data is kept

- Passwords are hashed with scrypt and a random salt, never stored in plain text. Ten wrong attempts lock the account for 15 minutes.
- Login tokens are signed and last 30 days. If `AUTH_SECRET` is left unset the server derives one from the database address, so set it.
- The database is yours. On Neon's free plan a few years of study logs are tiny (well under 10 MB). Check Neon's current plan limits and backup options in its dashboard.

## Hosting elsewhere

The `api` folder uses Vercel's function format, so Vercel is the host that works without changes. The database can be any Postgres (Neon, Supabase, Railway): set its connection string as `DATABASE_URL`.

## Changing the plan

Plan dates start Mon 7 Dec 2026 and CAT is set to 28 Nov 2027 (tentative). Edit the `B`, `MK` and `L` arrays in `index.html`.
