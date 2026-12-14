# Deployment runbook

## Current deployment

| Item                 | Value                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------- |
| Live URL             | https://warmup-two-mu.vercel.app                                                            |
| Repository           | https://github.com/ZuriMind/warmup                                                          |
| Supabase project ref | `ntsgkkbrqbzdjyxrtkjx`                                                                      |
| Supabase region      | `eu-west-1`                                                                                 |
| Vercel project       | `onojaonoja2s-projects/warmup`                                                              |
| Auth                 | Email signup enabled, email confirmation **off**, site URL and redirects configured         |
| Database             | Migrations applied and recorded; demo users/data seeded                                     |
| Verification         | Hosted RLS security suite passes, live signup/login/CRUD tested, `/api/health` returns `ok` |

Future code changes can be shipped with:

```bash
npx vercel --prod
```

The Vercel project was created through the CLI and is not currently connected to GitHub for automatic deploys. Use Vercel project settings to connect `ZuriMind/warmup` if automatic deploys are preferred.

The app is ready to deploy independently as well. Everything below uses free-tier services.

## What is still needed

- A hosted Supabase project (database + auth).
- A Vercel project connected to this repository.
- The demo data seeded into the hosted database.
- The production URL added back to Supabase auth redirects.

You can either follow the manual steps, or put the access tokens/keys in a git-ignored `.env.deploy.local` file and let the agent finish it.

> **Never commit real keys.** `.env*` is already ignored. The service-role key must not be added to Vercel.

---

## Option A — manual deployment

### 1. Create the Supabase project

1. Open <https://supabase.com/dashboard> and create a project.
   - Name: `zurimind-tally`
   - Region: closest to you (for example Frankfurt or London)
   - Plan: Free
2. Wait for provisioning.
3. Open **Project Settings → API** and copy:
   - Project URL
   - Publishable key (or legacy anon key)
   - Service-role / secret key (only for seeding)
   - Project ref (visible in the project URL/settings)

### 2. Configure auth

In **Authentication**:

1. **Providers → Email**: keep Email enabled. Turn **Confirm email** off so judges can sign up immediately.
2. **URL Configuration** while setting up:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/**`
3. After Vercel gives you the live URL, change Site URL to the live URL and add `https://<your-app>.vercel.app/**`.

### 3. Apply the database migrations

From this repository, in your terminal:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

You will be asked for the database password you chose when creating the project.

If you cannot use the CLI, open **SQL Editor** in Supabase and run either:

- the combined [`supabase/hosted_setup.sql`](./supabase/hosted_setup.sql) file, or
- these files in order:
  1. `supabase/migrations/20261214121000_init.sql`
  2. `supabase/migrations/20261214130000_fix_list_select_policy.sql`

### 4. Create the local deployment env file

Create `.env.deploy.local` in this folder (it is git-ignored):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-or-anon-key>
NEXT_PUBLIC_SITE_URL=https://<vercel-app>.vercel.app

SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
DEMO_EMAIL=demo@zurimind.dev
DEMO_PASSWORD=ZuriDemo!2026
DEMO_PARTNER_EMAIL=friend@zurimind.dev
DEMO_PARTNER_PASSWORD=ZuriFriend!2026
```

`NEXT_PUBLIC_SITE_URL` can be filled after step 6.

### 5. Deploy to Vercel

1. Push this repository to GitHub (the remote is already `https://github.com/ZuriMind/warmup.git`).
2. Open <https://vercel.com/new>, import the repository, and keep the default Next.js settings.
3. Add these **Production** environment variables:

| Variable                               | Value                                              |
| -------------------------------------- | -------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | your Supabase project URL                          |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable/anon key                               |
| `NEXT_PUBLIC_SITE_URL`                 | live Vercel URL (add after first deploy if needed) |

Do **not** add `SUPABASE_SERVICE_ROLE_KEY` to Vercel.

4. Deploy. Copy the production URL, for example `https://zurimind-tally.vercel.app`.
5. Update `NEXT_PUBLIC_SITE_URL` in Vercel and redeploy if you did not know the URL in advance.

### 6. Connect the live URL back to Supabase

In Supabase **Authentication → URL Configuration**:

- Site URL: `https://<your-app>.vercel.app`
- Redirect URLs:
  - `https://<your-app>.vercel.app/**`
  - `http://localhost:3000/**` (keep for local development)

### 7. Seed the hosted demo data

From this repository, with `.env.deploy.local` filled in:

```bash
node --env-file=.env.deploy.local scripts/seed-demo.mjs
```

Then verify the demo account on the live URL.

### 8. Verify

```bash
# Point a temporary env file at production and run the RLS checks
node --env-file=.env.deploy.local scripts/security-check.mjs
```

Manual smoke test:

1. Sign in with the demo account.
2. Open **Launch week**, add an item, complete it, refresh.
3. Sign out, confirm `/lists` redirects to `/login`.
4. Sign up with a second email in an incognito window.
5. Confirm the second user cannot open the demo list URL.
6. Confirm the second user can see **Team offsite** only after it is shared with their email.
7. Open `/api/health` — it should return `{"status":"ok"}`.

---

## Option B — let the agent finish it

Create `.env.deploy.local` with the final Supabase values above. Then add either:

### If you want the agent to create the Supabase project too

Create a personal access token at <https://supabase.com/dashboard/account/tokens> and add:

```dotenv
SUPABASE_ACCESS_TOKEN=sbp_...
SUPABASE_ORG_ID=<your-org-id>
SUPABASE_DB_PASSWORD=<a-new-strong-database-password>
SUPABASE_REGION=eu-west-1
```

The agent can then create the project, push migrations, configure auth, and seed it.

### If you want the agent to deploy to Vercel

Create a Vercel token at <https://vercel.com/account/tokens> and add:

```dotenv
VERCEL_TOKEN=...
```

The Vercel project can also be created/imported manually and the live URL sent back instead.

---

## Minimal handoff values

If you do everything manually, send back:

- Live URL
- Supabase project URL
- Supabase publishable/anon key (safe to share)
- Confirmation that migrations were applied
- Confirmation that the demo account was seeded (or the service-role key so it can be seeded)
- Whether the GitHub repository is public or shared with the judges

The README and this runbook can then be updated with the live URL and verified.
