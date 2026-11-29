# Release K: /me answers its real status; the page keeps a person signed in when the account can't load

## The step, verbatim (2026-11-29)

4. THEN BUILD RELEASE K, silent, on a new branch fix/k from master. Save this step as design/reliability/RELEASE_K.md and commit it first.
- The api: /me and /me/progress answer 404 only when the row really doesn't exist. Other errors get their real status (401 for an expired or invalid sign-in; 503 for a database-side failure) with the error text.
- The page, when loading the account: a 401 goes to sign-in as today; a 404 as today; anything else (5xx, a dropped connection) keeps the person signed in and shows a small notice, "Couldn't load your account. Retry" (four languages), and retries by itself with back-off. Someone who has just signed up never sees "Create a free account".
- Older copies of the app with the new api must behave as they do today (deploy order: the api, then the app).
- Checks: each answer (401, 404, 500, 503, a dropped connection) given to the first /me after sign-in and after sign-up, on the local stack through the slow proxy; signUp via common.js, onboard, bootcheck, home, youstates, house. Screenshots of the notice at 390 Light and Dark.
- Secret check, push fix/k and the screenshots. REPORT, then stop. Nothing from K merges or deploys until I've reviewed.

## What K changes (fix/k)

**The api** (supabase/functions; deploy first):
- `GET /me` and `GET /me/progress` read with `maybeSingle()`: 404 only when the row isn't there ("No profile row for
  this user" / "No progress row for this user"). Any other error gets its real status with PostgREST's text, through
  `dbErrorStatus` (_shared/supabaseClients.ts): 401 when PostgREST refused the token (401, PGRST30x: expired, invalid);
  503 for everything else (a 5xx, a dropped connection, a refused query). The 409 path of `PATCH /me/progress`
  re-reads the row the same way.
- "JWT issued at future" is 503, not 401: the token is good; the database's clock is behind auth's by more than
  fetchSkewRetry's 7.75 s outlasts (ME404's uncovered case). So that case is now kept signed in and retried by the page.
- The auth gate (api/index.ts, `authUser`): 401 when the auth server refuses the token (its 4xx, or no header); 503
  when it doesn't answer (a 5xx, a dropped connection). Before K both were 401, which sent the person to sign-in.

**The page** (deploy/index.html; deploy second):
- `loadProfile` / `loadProgress`: a 401, a 404 (or no session) are as before: signed out. Anything else keeps the person
  signed in: the profile is filled from the session (id, email, name; the trial from the account's creation day, as
  the sign-up trigger sets it; no plan), progress starts empty, and the notice "Couldn't load your account. Retry"
  shows under the top bar (above the onboarding card; en, fr, es, tr). The page tries again by itself: 2, 5, 15, 30 s,
  then every 60 s, ±20 %; at once on Retry or when the device comes back online.
- Nothing is saved while a row is missing (saveProfile/saveProgress hold; wuServerSync waits). What the person does
  meanwhile is kept on the page and, when the rows load, merged: progress three ways (release J's progressMerge3, the
  empty start as the base: the row's values plus what was earned), a profile field changed meanwhile wins over the
  row's; then saved. A level reached on the server isn't announced again (as J5).
- A retry answered 401/404 signs out as a first load would (a 404 on progress alone: progress empty, as before).
- Sign-out clears the wait and the notice.

**Older copies of the app with K's api** behave as today: they treat every error from /me alike (profile null:
signed out), so a 401 or a 503 where there was a 404 changes nothing for them (kcheck's "older app" cases). Deploy
order: the api, then the app. A rollback of the api alone leaves K's page with the old api's 404s: signed out, as today.

Not covered: an existing paid subscriber whose /me doesn't load sees the plan as none (the placeholder has no plan)
until it loads: the plan gates (Choir World, the exercise cap) show locked meanwhile. Before K they were signed out.

## Checks (local stack, slow proxy; scripts/release-k/checksK.sh, logs/checksK-2026-11-29T09-23-42 + kapi's own run)

| Check | Result |
|---|---|
| kapi: the api's statuses (valid 200; no header, garbage, expired 401; iat +31 s 200; iat +45 s 503 "JWT issued at future"; select revoked 503 "permission denied"; the auth server stopped 503; a missing progress row 404, /me still 200; a missing profile row 404) | PASS 21/21 |
| kcheck: the first GET /me answered 401, 404, 500, 503, dropped, after sign-in and after sign-up; 401/404 as before; 500/503/dropped signed in all along, "Create a free account" never shown, the notice shown (~2 s) then gone when the page's retry loads the real row (~4-6 s); XP earned while progress was missing merged (40 + 7 = 47, saved); a profile field changed meanwhile saved; Retry loads at once; the older app (master's page) with K's api: signed in normally, signed out on 401/404/503 as before | PASS 54/54 |
| kshots: the notice at 390, Light and Dark (en), and fr, es, tr; the account loaded, the notice gone | PASS (scripts/release-k/shots/) |
| signUp via common.js ×10 | PASS 10/10 |
| onboard | PASS |
| bootcheck | PASS 9/9 |
| home | PASS 102/102 |
| youstates | PASS (equal except the expected changes) |
| house | PASS 1051/1051 |

Test accounts: 0 `voxcoach-%@example.com` left, locally and on production. Nothing from K is merged or deployed.

## To deploy (waits for the user's review)

1. The api Edge Function: `npx supabase functions deploy api --project-ref ccharikhpeqtzpobarxi` (no migration).
2. Merge fix/k --no-ff, push master; the user runs the Vercel line for the page.
Rollback: the page to J (dpl_4gvARESCEVUC1QYcLcWqAkTvHSyv), then the api from master before the merge.

## Review and deploy (2026-11-29, the user's step, verbatim)

Release K approved: I've read authUser, dbErrorStatus, the routes and the page's pending state on GitHub (saves are held while the rows are missing; onboarding only opens on sign-up, so an existing user won't see it). Add this message to design/reliability/RELEASE_K.md under "Review and deploy" and commit it first on fix/k. AC power, the run lock and time limits on.

Function logs: I'll read them in the Supabase dashboard myself. Never ask for the token.

1. WAIT FOR "deploy". Say you're ready and wait for me to type it.

2. AFTER I TYPE "deploy", in this order
a) Deploy the api Edge Function from fix/k. Confirm on production: /me and /me/progress answer 200 for a good sign-in and 401 for an expired one, and the live app (J) behaves as today.
b) Merge fix/k into master with --no-ff, run the secret check, push master, and tell me it's pushed. I run the Vercel line myself.
c) Confirm that deploy-alegra1122.vercel.app serves the new deployment; otherwise give me the exact vercel promote line with the real dpl id.
Rollback: the app goes back to J (dpl_4gvARESCEVUC1QYcLcWqAkTvHSyv), and the api is redeployed from master as it was before K's merge (an older app treats every error alike).

3. PRODUCTION CHECKS: prod.sh (core), 30 sign-ups through the page, signUp via common.js, onboard, the kcheck cases that can run on production (a dropped connection and a 503 injected in the page on the first /me, after sign-in and after sign-up), progresssave, roundtrip, outoforder, bootcheck, home, youstates, house. Rollback rule as before. Delete the test accounts; push the results to review/k-prod. When everything passes: delete fix/k, fix/me404, review/me404-prod and review/saveJ-prod. HANDOFF: K live, its dpl id the app's rollback target, and the api version.

4. THEN, silent and low priority: Survey I2, the octave "first strong peak" rule. Branch survey/octave2 from master; save this step as design/accuracy/SURVEY_I2.md and commit it first. On Survey I's VocalSet noise set, measure the rule "take the first peak within 85% of the highest" (and 80% and 90%): wrong-octave frames at 10 and 20 dB, and every clean frame it changes (which tools, by how many points). Scratch branch only, no app change. Push survey/octave2. REPORT, then stop.
