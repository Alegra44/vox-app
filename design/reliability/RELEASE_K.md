# Release K: /me answers its real status; the page keeps a person signed in when the account can't load

## The step, verbatim (2026-11-29)

4. THEN BUILD RELEASE K, silent, on a new branch fix/k from master. Save this step as design/reliability/RELEASE_K.md and commit it first.
- The api: /me and /me/progress answer 404 only when the row really doesn't exist. Other errors get their real status (401 for an expired or invalid sign-in; 503 for a database-side failure) with the error text.
- The page, when loading the account: a 401 goes to sign-in as today; a 404 as today; anything else (5xx, a dropped connection) keeps the person signed in and shows a small notice, "Couldn't load your account. Retry" (four languages), and retries by itself with back-off. Someone who has just signed up never sees "Create a free account".
- Older copies of the app with the new api must behave as they do today (deploy order: the api, then the app).
- Checks: each answer (401, 404, 500, 503, a dropped connection) given to the first /me after sign-in and after sign-up, on the local stack through the slow proxy; signUp via common.js, onboard, bootcheck, home, youstates, house. Screenshots of the notice at 390 Light and Dark.
- Secret check, push fix/k and the screenshots. REPORT, then stop. Nothing from K merges or deploys until I've reviewed.
