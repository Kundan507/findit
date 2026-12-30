# FindIt: Smart Lost & Found

React + Tailwind CSS + Supabase + Lucide, deployable on Vercel.

## Run locally (Node 20+)

1. Create a project at supabase.com.
2. SQL Editor: paste all of `supabase/schema.sql` and run it once.
3. Authentication > URL Configuration: set Site URL to `http://localhost:5173` and add
   `http://localhost:5173/**` to Redirect URLs.
4. `cp .env.example .env` and fill in the project URL and public anon/publishable key.
5. `npm install`, then `npm run dev`.
6. `npm test` runs the matching tests.

Make yourself admin: sign up in the app, then run the commented `update` at the end of `schema.sql`.

Supabase's built-in email sender is heavily rate limited. For a demo, turn off "Confirm email"
(Authentication > Sign In / Providers > Email) or configure your own SMTP.

## Deploy to Vercel

1. Push this folder to a GitHub repository (`.env` is git-ignored).
2. Vercel > Add New > Project > import it. Framework preset: Vite.
3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then deploy.
4. In Supabase URL Configuration, set Site URL to your Vercel URL and add `https://your-app.vercel.app/**`.

`vercel.json` makes page refreshes work on routes such as `/browse`.

## Test before a demo (use two accounts, plus an admin)

1. A posts a found item with a photo. B posts a similar lost item: each should list the other as a match.
2. Signed out: the private detail is not visible.
3. B claims A's item. A rejects. B disputes. The admin approves.
4. B and A can now see each other's contact details.
5. Admin hides a listing and blocks a user; the blocked user cannot post or claim.

## How it works

- Matching (`src/lib/match.js`): category 40, shared words 35, location 25, minus 30 if the dates
  are impossible. A match needs 45+ and some shared word or place. No AI API.
- On a found item a claim means "this is mine"; on a lost item it means "I found this".
- Security is enforced in the database: RLS, column privileges and checked SQL functions.
  Private details are in `item_private`; contacts are released only after approval.
- Item photos are public. Users are told to cover sensitive information.

## Not in this MVP

Password reset, editing a listing, email notifications and CAPTCHA. Add rate limiting before a public launch.

## Phase 1 of the AI upgrade (frontend)

New pages: `/welcome` (onboarding tour), `/matches` (SmartMatch results) and `/claims` (My claims).
No database changes are needed.

Planned architecture: React (Vercel) > Supabase (auth, Postgres, storage). Phase 4 adds a Python
FastAPI service for Sentence Transformer and image embeddings; `src/lib/match.js` stays as the fallback.
Still to build: semantic matching, map view (needs coordinates in the database), notifications,
image similarity, voice reporting, duplicate detection and recovery analytics.
