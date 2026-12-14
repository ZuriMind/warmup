# Tally

A small, focused to-do list with private accounts, multiple lists, due dates, sharing, filters and drag-and-drop ordering.

Built for the ZuriMind warm-up exercise: take a well-understood product from an empty repo to a live, public URL.

![CI](https://github.com/ZuriMind/warmup/actions/workflows/ci.yml/badge.svg)

- **Live app:** https://warmup-two-mu.vercel.app
- **Repository:** https://github.com/ZuriMind/warmup
- **Deployment runbook:** [DEPLOYMENT.md](./DEPLOYMENT.md)
- **Brief:** [Warm Up Exercise Brief_ To-Do List Web App.pdf](./Warm%20Up%20Exercise%20Brief_%20To-Do%20List%20Web%20App.pdf)

## Screenshots

| Dashboard                                      | List                                        |
| ---------------------------------------------- | ------------------------------------------- |
| ![Dashboard](./docs/screenshots/dashboard.png) | ![List detail](./docs/screenshots/list.png) |

| Mobile                                                       | Dark mode                                      |
| ------------------------------------------------------------ | ---------------------------------------------- |
| ![Mobile dashboard](./docs/screenshots/dashboard-mobile.png) | ![Dark list](./docs/screenshots/list-dark.png) |

## Test account

| Account               | Email                 | Password          |
| --------------------- | --------------------- | ----------------- |
| Demo (primary)        | `demo@zurimind.dev`   | `ZuriDemo!2026`   |
| Friend (sharing demo) | `friend@zurimind.dev` | `ZuriFriend!2026` |

The demo account owns **Launch week** and **Groceries**, and has **Team offsite** shared with them. The friend account owns **Team offsite** and can see the demo account as a collaborator. The seed includes open items, completed items, future due dates and an overdue item.

## What was built

**Required**

- Email/password sign up, sign in, sign out and persistent cookie sessions.
- Clear errors for empty fields, invalid credentials and duplicate accounts.
- Guests are redirected to login; list data is never rendered for signed-out visitors.
- Create, rename and delete lists (delete has a confirmation dialog).
- Add, edit, complete/uncomplete and delete items.
- Completed items are struck through, muted and moved into a Done section.
- Open-item counts on every list card, list header and filter tab.
- All data lives in Supabase Postgres and is visible across browsers/devices.
- Strict per-user isolation, including crafted URLs and direct API requests.
- Responsive layout from 375 px phones to desktop.
- Public HTTPS deployment on Vercel, with README and a populated test account.

**Stretch goals implemented**

- Due dates with overdue highlighting.
- Drag-and-drop item ordering, persisted through an atomic RPC; keyboard sorting included.
- All / Open / Done filters and “Clear completed”.
- Password reset by email.
- Share a list with another user by email, with owner-only metadata controls and revoke.
- Automated tests: Vitest unit tests, Playwright end-to-end tests, and an RLS security script.
- GitHub Actions CI (lint, typecheck, unit tests, production build).
- Accessibility: labelled controls, keyboard drag handles, focus management, live regions, skip link and reduced-motion support.
- Dark mode with system default and light/dark/system toggle.

Google/GitHub sign-in was not enabled because it requires OAuth credentials for a production domain. The brief allows password reset **or** social login; password reset is implemented instead.

## Stack

- **Framework:** Next.js 16 App Router, React 19, TypeScript strict
- **UI:** Tailwind CSS v4, Radix Dialog/Dropdown primitives, Lucide icons, Sonner toasts, next-themes
- **Auth and database:** Supabase Auth + Postgres, with Row Level Security on every table
- **Mutations:** Next.js Server Actions, Zod validation
- **Drag and drop:** dnd-kit
- **Tests:** Vitest, Playwright, a Node RLS verification script
- **Hosting:** Vercel (`*.vercel.app`, automatic HTTPS), Supabase managed Postgres
- **CI:** GitHub Actions

## Security design

Data isolation is enforced twice: in the server actions and in Postgres.

1. **Server actions** call `requireUser()` and resolve every list/item through the signed-in user's Supabase client. Foreign IDs return a 404 or a safe generic error; there is no client-supplied `user_id`.
2. **Row Level Security** is enabled on `lists`, `list_shares` and `items`. Authenticated users can only read lists they own or that are shared with their JWT email. Only owners can rename/delete/share a list. Shared recipients can manage items but cannot change list metadata.
3. **List ownership checks are direct row comparisons** (`owner_id = auth.uid()`) so inserts with `RETURNING` do not fail due to snapshot visibility. Shared visibility uses a small `security definer` helper with a locked `search_path`.
4. **Sessions** are stored in HTTP-only Supabase cookies and refreshed in Next.js `proxy.ts` using `getClaims()`. Authenticated pages are dynamic and send `Cache-Control: private, no-store`.
5. **Passwords** are hashed by Supabase Auth and never stored or logged by the app.
6. **Secrets**: only the Supabase URL and publishable key are public. The service-role key is used by the local seed script and is not an application runtime variable.
7. **Open redirect protection** normalizes every `next` parameter. Server Actions and database-level validation bound all input lengths and types; React escapes item text.
8. **Headers** disable framing, MIME sniffing and unnecessary browser capabilities. Vercel terminates HTTPS and HSTS.

Run the proof:

```bash
npm run test:rls
```

It signs in as both demo users and confirms that anonymous access, cross-user reads/writes, foreign item insertion, foreign sharing, owner-only metadata changes and shared-list permissions behave correctly. It also verifies the reorder RPC.

## Data model

```text
lists
  id uuid PK
  owner_id uuid -> auth.users(id) on delete cascade
  name text (1-120 chars)
  created_at, updated_at

list_shares
  list_id uuid -> lists(id) on delete cascade
  email text (normalised lowercase)
  created_at
  PK (list_id, email)

items
  id uuid PK
  list_id uuid -> lists(id) on delete cascade
  body text (1-500 chars)
  is_done boolean
  completed_at timestamptz null
  due_date date null
  position integer
  created_at, updated_at
```

A `list_overviews` view provides per-list item counts under the caller's RLS. Reordering is handled by `reorder_items(list_id, item_ids[])`.

Migrations live in [`supabase/migrations`](./supabase/migrations). For a one-paste setup through the Supabase dashboard SQL editor, use [`supabase/hosted_setup.sql`](./supabase/hosted_setup.sql).

## Run locally

### Option A — local Supabase stack (Docker)

Requirements: Node.js 20.19+ (24 recommended), Docker Desktop.

```bash
npm install
npx supabase start
npm run setup:local     # writes .env.local from the local stack
npx supabase db reset   # applies migrations
npm run seed:demo
npm run dev
```

Open <http://localhost:3000> and sign in with the demo account above.

Local email (password-reset) messages can be viewed in Mailpit at <http://127.0.0.1:54324>.

### Option B — hosted Supabase project

1. Create a project at <https://supabase.com/dashboard>.
2. In **Authentication → Providers → Email**, turn **Confirm email** off for this challenge so judges can sign up instantly.
3. In **Authentication → URL Configuration**, set:
   - Site URL: `http://localhost:3000` while developing, then your Vercel URL.
   - Redirect URLs: `http://localhost:3000/**` and `https://<your-app>.vercel.app/**`.
4. Link the project and push the migrations:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

5. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy anon key)
   - `NEXT_PUBLIC_SITE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (seed script only)
6. Create the demo users and data, then run the app:

```bash
npm run seed:demo
npm run dev
```

### Environment variables

| Variable                                      | Required  | Public? | Purpose                                                  |
| --------------------------------------------- | --------- | ------- | -------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                    | yes       | yes     | Supabase project URL                                     |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`        | yes       | yes     | RLS-protected publishable/anon key                       |
| `NEXT_PUBLIC_SITE_URL`                        | yes       | yes     | Canonical app URL, used in auth email links              |
| `SUPABASE_SERVICE_ROLE_KEY`                   | seed only | **no**  | Creates demo users and rows locally; never set in Vercel |
| `DEMO_EMAIL`, `DEMO_PASSWORD`                 | seed only | —       | Primary demo credentials                                 |
| `DEMO_PARTNER_EMAIL`, `DEMO_PARTNER_PASSWORD` | seed only | —       | Sharing demo credentials                                 |

## Scripts

| Command                        | What it does                                                     |
| ------------------------------ | ---------------------------------------------------------------- |
| `npm run dev`                  | Start the Next.js dev server                                     |
| `npm run build` / `npm start`  | Production build / serve                                         |
| `npm run lint`                 | ESLint                                                           |
| `npm run typecheck`            | `tsc --noEmit`                                                   |
| `npm test`                     | Vitest unit tests                                                |
| `npm run test:e2e`             | Playwright end-to-end tests (needs local Supabase + seeded data) |
| `npm run test:rls`             | Live RLS security checks against the configured Supabase project |
| `npm run db:start` / `db:stop` | Start/stop local Supabase                                        |
| `npm run db:reset`             | Reset and re-migrate local Supabase                              |
| `npm run db:push`              | Push migrations to a linked hosted project                       |
| `npm run db:types`             | Regenerate TypeScript DB types                                   |
| `npm run seed:demo`            | Create/update demo users and sample data                         |
| `npm run setup:local`          | Write `.env.local` from the local Supabase stack                 |

Playwright browsers are installed once with `npx playwright install chromium`.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import it into Vercel. Framework preset: **Next.js**; Node 24; default build command.
3. Add the three required environment variables above to **Production** (do **not** add `SUPABASE_SERVICE_ROLE_KEY`).
4. Deploy and copy the production URL.
5. In Supabase **Authentication → URL Configuration**, set Site URL to the Vercel URL and add `https://<your-app>.vercel.app/**` to redirect URLs.
6. Seed the hosted project once from your machine, using a local `.env.local` pointed at production:

```bash
npm run seed:demo
```

7. Verify the live app with the demo account, then run `npm run test:rls` against the hosted project.
8. `vercel.json` includes a daily `/api/health` cron. It is data-free and also helps keep a free Supabase project from idling.

## Testing summary

- **9 unit tests** cover redirect sanitization, email normalization, due-date/overdue logic, name formatting, sorting, counts and filters.
- **7 Playwright tests** cover guest redirects, bad credentials, session persistence/logout, item CRUD + due dates, list signup/create/rename/delete, filters + clear completed, and cross-user isolation plus UI sharing.
- **Security script** exercises RLS directly against the Supabase REST API.
- CI runs lint, typecheck, unit tests and a production build on every push.

## Known issues and limitations

- Email confirmation is disabled for the challenge so judges can sign up immediately. A production app should enable verification.
- Password-reset delivery uses Supabase's email service; free projects have strict sending limits. The flow is implemented and tested locally via Mailpit, but deliverability on a free hosted project can be delayed or land in spam.
- Google/GitHub OAuth is not enabled (requires production OAuth credentials).
- Shared recipients can edit items but cannot rename, delete or re-share the list; this is intentional.
- Drag-and-drop reorders open items. Completed items stay grouped at the bottom by completion time.
- No realtime collaboration or optimistic conflict resolution; a refresh shows the latest server state.
- Free-tier Supabase projects can pause after a week of inactivity. The daily health cron is intended to prevent that, but a paid tier is recommended for long judging periods.
- The app intentionally supports modern evergreen browsers.

## Project structure

```text
src/app/(auth)/          Login, register, password reset + server actions
src/app/(app)/lists/     Dashboard, list detail, list/item server actions
src/components/          Auth, list, item and UI components
src/lib/                 Supabase clients, auth guard, data queries, validation
src/proxy.ts             Session refresh and route protection
supabase/migrations/     Schema, RLS, helpers, view and reorder RPC
scripts/                 Demo seed + RLS verification
tests/e2e/               Playwright end-to-end coverage
```
