# Stripe: survey and spec (no code yet)

**Superseded by PADDLE.md (user, 2026-12-29: payments go through Paddle, not Stripe).** Kept for the survey (§1–§2).

Branch `spec/stripe` from master 5e9ab5b (release M live). Survey and spec only; billing gets the user's review before any
code. The step (user, 2026-12-05), verbatim:

> 2. STRIPE: SURVEY AND SPEC ONLY, no building yet. Billing gets my review before any code.
> - Read what exists: the api's billing routes, the webhook handler, the billing columns and their protection (migrations), the Plans page and paywall, the 21-day trial and the "not on sale" states.
> - Write design/billing/STRIPE.md: what exists and works; what's missing; the full flow (Plans, checkout session, Stripe's hosted checkout, webhook, plan set server-side only, the app reads it); the 4 prices and how they map to plans; cancelling and the customer portal; a failed payment; the trial's end; refunds; the webhook's signature check and replay safety; what switches off "not on sale". Secrets named only as Supabase secrets, never values.
> - A test plan that needs no real key: stripe-mock in Colima for the API calls, and webhook events signed locally with a test-only secret, on the local stack.
> - What can be built before the user's key and price IDs arrive, and what's left after.
> - Branch spec/stripe, secret check, push. REPORT, then stop.

Sources read: `supabase/functions/api/routes/billing.ts`, `api/index.ts`, `_shared/supabaseClients.ts`,
`_shared/patchableColumns.ts`, `supabase/config.toml` (`[functions.api]`), migrations 0001, 0006, 0007,
`scripts/billing-verify/protected-columns.js`, `scripts/smoke-test-billing.md`, BACKEND.md, the backend spec
(`voxcoach-backend-migration-spec.md` §6), and in `deploy/index.html` the Plans page (`#panel-pricing`), the paywall
(`openPaywallPrompt`), the "not on sale" sheet (`#plansSoonOverlay`, `PLANS_ON_SALE`), the unreachable demo checkout
(`openDemoCheckout`, `#checkoutModalOverlay`) and the access model (`isInTrial`, `hasActiveSubscription`, `isPaid`,
`hasChoirAccess`, `hasChoirWorldAccess`, `hasTeacherAccess`).

## 1. What exists

### Server (the `api` Edge Function, version 12 live)
- `POST /api/billing/checkout-session` (user JWT): `{planId}` → the plan's Price ID from the secrets; creates a Stripe
  customer on first use (`metadata.supabase_user_id`), saves its id, creates a Checkout Session (`mode: subscription`,
  `success_url = APP_URL/?checkout=success`, `cancel_url = …cancelled`, `metadata: {supabase_user_id, plan_id}`), returns
  `{url}`.
- `POST /api/billing/webhook` (no JWT; `index.ts` exempts the path, `config.toml` sets `verify_jwt = false` for `api`):
  verifies `Stripe-Signature` with `constructEventAsync` and the webhook secret, then with the service-role client:
  - `checkout.session.completed`: retrieves the session with its line items, maps the price to a plan, sets
    `subscription_plan`, `stripe_customer_id`, clears `payment_failed_at`, **matched by `stripe_customer_id`**;
  - `customer.subscription.updated`: the plan from the first item's price, clears `payment_failed_at`;
  - `customer.subscription.deleted`: `subscription_plan = null`;
  - `invoice.payment_failed`: `payment_failed_at = now()`.
- The Stripe client is built lazily (a missing key breaks only billing, not the function), `npm:stripe@17`, API version
  pinned `2024-06-20`, the fetch HTTP client.
- Price mapping both ways from the four Price ID secrets (§3).

### Database
- `users.subscription_plan` (check: monthly, yearly, teacher, choir, or null), `stripe_customer_id` (unique),
  `payment_failed_at`, `trial_start_date` (set by `handle_new_user()` at signup, `current_date`).
- **Protected (0006, 0007, live):** a trigger rejects any change to `subscription_plan`, `stripe_customer_id`,
  `payment_failed_at` or `trial_start_date` made as `authenticated`/`anon`; service_role, security-definer functions and
  migrations still write them. `PATCH /api/me`'s allow-list drops them too. Checked by
  `scripts/billing-verify/protected-columns.js` (production and local).

### App
- Plans page: Monthly $9.99/mo, Yearly $79/yr, Teacher $29/mo ("Coming later", no button), Choir/Studio $79/mo; each
  button `data-plan`, `data-price`. The current plan's button reads "Current plan", disabled.
- **Not on sale** (`PLANS_ON_SALE = false`): the line at the top of Plans (`#pricingNotOnSale`); every plan button opens
  `#plansSoonOverlay` ("Paid plans aren't on sale yet", changes nothing; signed out: sign in first); the paywall shows no
  price chip, and after day 21 says `paywall_expired_notonsale`.
- The demo checkout (`openDemoCheckout`, "Simulate successful subscription") is still in the code, unreachable. Its
  confirm writes `profile.subscriptionPlan` locally and `saveProfile`, which the server drops.
- Access, all client-side: `isPaid() = plan || in trial`; the trial is 21 days from `trialStartDay()` (local date, release
  C); `hasChoirAccess` (trial, choir, monthly, yearly), `hasChoirWorldAccess` (trial, choir), `hasTeacherAccess` (trial,
  teacher). The plan comes from `GET /api/me` (`subscription_plan` → `profile.subscriptionPlan`).

### What works (verified or by reading)
- The columns can't be written by a user (verified, 0006/0007 checks).
- The webhook path is reachable without a JWT and verifies the signature before doing anything.
- Plan → price → plan mapping; the lazy client; the "not on sale" states (checked in phase 8/9 runs).
- **Never run against Stripe**: there is no key; `smoke-test-billing.md` is a manual plan that was never carried out.

## 2. What's missing or wrong

Bugs in the existing code (it would not work as written):
1. **The customer id is never saved.** `checkout-session` writes `stripe_customer_id` with the *user* client; 0006's trigger
   rejects that, and the result isn't checked. So the next checkout creates another customer, and
   `checkout.session.completed` matches `.eq("stripe_customer_id", …)` against no row: **the plan is never set.** The write
   must use the service client (as HANDOFF already notes), and the webhook must find the user by `client_reference_id` /
   `metadata.supabase_user_id`, not by the customer id alone.
2. **Status is ignored.** `subscription.updated` sets the plan whatever the status (`incomplete`, `past_due`, `unpaid`,
   `canceled` are all "plan set"), and clears `payment_failed_at` on any update.
3. **No replay or duplicate safety.** Stripe retries and may send an event more than once; the signature check accepts a
   replay inside its 5-minute tolerance; events can arrive out of order (an old `updated` after `deleted` would give the
   plan back).
4. **Two checkouts at once** create two customers (no idempotency key); a user with a plan can buy a second subscription.
5. `success_url` / `cancel_url` use `APP_URL`, default `http://localhost:8080`; nothing in the app reads `?checkout=`.
6. The customer's email comes from `users.email`, which can drift from the login email (`auth.users`).

Missing:
- A customer portal route (cancel, change plan, update card, invoices).
- The app's real flow: plan button → checkout; the return (`?checkout=success`: wait for the webhook, then show the plan);
  the failed-payment notice (`payment_failed_at` is not read anywhere in the app).
- A server-side "on sale" switch; refusing plans not on sale (Teacher).
- Subscription state on the row: subscription id, status, period end, cancel-at-period-end (needed for "ends on …" and
  ordering).
- An event log for idempotency.
- Tests: none for billing beyond the protected columns.
- Known and out of scope here: the paid features are gated in the browser only (backend spec §6.3 asks for server-side
  checks on endpoints that "gate real value"). The tools run in the browser; the API serves the account's data.
  **Out of scope (review decision)**; revisit if a feature ever costs us per use on the server.

## 3. The four prices

From the backend spec §6.1 and the Plans page (USD):

| plan id | Stripe product | price | interval | secret holding the Price ID | on sale at launch |
|---|---|---|---|---|---|
| `monthly` | VoxCoach Individual | $9.99 | month | `STRIPE_PRICE_MONTHLY` | yes |
| `yearly` | VoxCoach Individual | $79.00 | year | `STRIPE_PRICE_YEARLY` | yes |
| `teacher` | VoxCoach Teacher | $29.00 | month | `STRIPE_PRICE_TEACHER` | no ("Coming later" on Plans) |
| `choir` | VoxCoach Choir/Studio | $79.00 | month | `STRIPE_PRICE_CHOIR` | yes |

- One product per audience, prices under it; the mapping is by Price ID only (names and amounts can change in Stripe
  without code). A price not in the four secrets maps to no plan (logged, access unchanged).
- **The amounts shown in the app come from Stripe** (review 5 Dec), via `GET /api/billing/plans` (§10): the Plans
  rows, the buttons' `data-price` and the paywall chip use them. While they're unknown (no answer yet, an error, no key)
  **no price is shown** (as in today's not-on-sale states). The hard-coded `$9.99` / `$79` texts go.
- `teacher` keeps its secret slot; the server refuses it until it's on sale.

## 4. The flow

```
Plans → POST /api/billing/checkout-session {planId} → {url} → Stripe Checkout (hosted) → success_url
                                                                   │
                                                  Stripe → POST /api/billing/webhook (signed)
                                                                   │  service role, by user id
                                                   users: plan, status, period end, customer, subscription
                                                                   │
                                         the app: GET /api/me (on return: until the plan shows, up to ~20 s)
```

1. **Plans (app).** Signed out: sign in first (as now). Not on sale: the "not on sale" sheet (as now). On sale: the
   button shows a spinner, calls `checkout-session`, then `location.assign(url)`. A user with an active plan doesn't get
   checkout: their buttons open the portal ("Manage plan").
2. **Checkout session (server).** Checks: the plan is on sale; the user has no active subscription (else 409 → the app
   opens the portal). Customer: the row's `stripe_customer_id`, else `customers.create` with idempotency key
   `cus-<user id>` and the auth email, saved with the **service client** only where `stripe_customer_id is null`
   (a second request reads it back). Session: `mode: subscription`, the price, `customer`, `client_reference_id = user
   id`, `metadata` and `subscription_data.metadata` = `{supabase_user_id, plan_id}`, `success_url =
   <APP_URL>/?checkout=success&session_id={CHECKOUT_SESSION_ID}`, `cancel_url = <APP_URL>/?checkout=cancelled`,
   `allow_promotion_codes: true` (review: allowed; none exist until created in the dashboard), the trial rule (§7).
   Idempotency key **per user, plan and minute** (`cs-<user id>-<plan>-<minute>`), so a double tap gives one session;
   the plan is in the key because Stripe refuses a key reused with different parameters (review fix).
   **`APP_URL` unset → 503** (`billing not configured`), never a session pointing at localhost (review fix); the default
   `http://localhost:8080` in `billing.ts` goes.
3. **Stripe Checkout** (hosted): card entry, SCA, receipts, all Stripe's.
4. **Webhook (server).** §8 for safety. It never trusts the event's copy of the subscription: for any subscription event
   it retrieves the subscription from Stripe and writes its current state (order-independent):
   - user: by `subscription.metadata.supabase_user_id`, else by customer id;
   - `subscription_plan` = the plan of its price **if the status is `active`, `trialing` or `past_due`**, else null
     (`incomplete`, `incomplete_expired`, `unpaid`, `canceled`, `paused`);
   - also `stripe_subscription_id`, `subscription_status`, `current_period_end`, `cancel_at_period_end`;
   - `payment_failed_at` **follows the fresh status too, not the event** (review fix): `past_due` or `unpaid` → set to
     now if it's null (kept if already set: the first time seen); `active` or `trialing` → null; otherwise unchanged.
     So an old `invoice.payment_failed` arriving after `invoice.paid` reads an `active` subscription and doesn't set it.
   Events: `checkout.session.completed` (customer + subscription id, then as above), `customer.subscription.created`,
   `.updated`, `.deleted`, `invoice.paid` and `invoice.payment_failed` (both: retrieve the invoice's subscription and
   apply the same state write; neither touches the flag directly).
5. **The plan is set server-side only.** The columns stay protected (0006/0007, extended to the new ones). The app
   never writes them; the demo checkout is deleted.
6. **The app reads it.** `GET /api/me` as now (the new columns come with `select *`). On `?checkout=success`: a "Confirming
   your payment" state, `/me` every 2 s up to 20 s; plan there → toast, the page re-renders (the same calls the demo
   confirm made); not yet → "Payment received; your plan will show in a minute" and one more check on the next focus.
   `?checkout=cancelled`: nothing changes, a quiet toast. The query is removed from the URL after.

## 5. Cancelling and the customer portal

- `POST /api/billing/portal` (user JWT): `billing_portal.sessions.create({customer, return_url: <APP_URL>/?portal=return})`
  → `{url}`. No customer → 404. `APP_URL` unset → 503 (review fix).
- Portal configuration (in Stripe, once, test and live): cancel **at period end** (keeps access until then), plan
  switching between Monthly, Yearly and Choir (proration: Stripe's default, review decision), card update, invoice history.
- In the app: "Manage plan" on Plans (and You → Plan) for anyone with a customer id. While `cancel_at_period_end`:
  "Your plan ends on <date>" (Plans, You), access until then; at the end `subscription.deleted` → plan null → the app's
  existing day-21-over states (trial ended, plans on sale).

## 6. A failed payment

- A failed renewal: the subscription becomes `past_due`; the webhook (on `invoice.payment_failed` or the subscription's
  update) reads that status and sets `payment_failed_at` (first time seen, §4.4); access continues (plan kept while
  `past_due`).
- The app: a non-blocking notice on Home and Plans while `payment_failed_at` is set: "Your last payment didn't go
  through. Update your card to keep your plan." → the portal. Not a modal; at most once a day as a toast.
- Stripe retries (Smart Retries, dashboard setting) and emails the customer (dashboard setting). When retries are
  exhausted: **cancel the subscription** (review decision; the dashboard's setting) → `deleted` → plan null.
- Paid again (`active`) → `payment_failed_at` cleared, by the status, whichever event brings it.

## 7. The trial's end

- The 21-day trial stays as it is: the app's own date (`trial_start_date`, server-set, protected), no Stripe object.
- Day 21 over and no plan: today's "expired" states, with plans on sale the paywall names the plan and price
  (`paywall_trialended_*`), Plans shows the comparison card (existing).
- **Buying during the trial (review: option b).** Billed when the free days end: the server sets
  `subscription_data.trial_end` to the end of the trial's last day (from `trial_start_date` + 21 days, the server's
  date; the app's local-day rule may differ by a day at most, in the singer's favour if the server's date is later). With
  **under 2 days left** (Stripe's minimum), no `trial_end`: charged now. The subscription is `trialing` until then (plan
  set by the status rule), and Checkout shows "free until …". After day 21: charged now.
- No card is asked at signup (as now).

## 8. The webhook's signature and replay safety

- Signature: `stripe.webhooks.constructEventAsync(rawBody, header, STRIPE_WEBHOOK_SECRET)` on the **raw** body (Hono's
  `c.req.text()` before any JSON parse, as now). Tolerance: Stripe's default 300 s. Failure → 400, nothing written,
  nothing logged beyond the reason.
- Replays and duplicates: a table `billing_events (id text primary key, type text, received_at timestamptz,
  processed_at timestamptz)`, service-role only (RLS on, no policies). The handler inserts the event id first; a
  conflict (already processed) → 200 and nothing else. Processing failure → the row's `processed_at` stays null and the
  handler returns 500 so Stripe retries (the retry sees an unprocessed row and goes on).
- Order: state is read fresh from Stripe (§4.4), so an old event can't undo a newer state.
- Only the event types above are handled; others → 200, ignored.
- The secret is per endpoint; test and live endpoints have their own.

## 9. Refunds

- **By hand in the dashboard, on request** (review decision); no app UI and **no refund promise in the app**. A refund
  alone doesn't change access; a full refund goes **with "cancel immediately"**, which sends `subscription.deleted` →
  plan null.
  `charge.refunded` isn't handled; optionally logged to `billing_events` for the record.
- Disputes (`charge.dispute.created`): no automatic action; Stripe emails the account owner.

## 10. What switches off "not on sale"

One server switch, read by the app, so opening sales needs no app deploy once the code is live:
- Supabase secret `BILLING_ON_SALE` = a list of plan ids (e.g. `monthly,yearly,choir`); empty/unset = nothing on sale.
- `GET /api/billing/plans` (public, like feedback) → `{onSale: [...], prices: {plan: {amount, currency, interval}}}`
  (amounts read from Stripe and cached a few minutes; with no key: `onSale: []`).
- The app replaces the constant `PLANS_ON_SALE` with this answer (default "not on sale" when it fails or is slow):
  `#pricingNotOnSale` hidden, the paywall's price chip and `paywall_trialended_*` texts, plan buttons go to checkout.
  Per plan: a plan not in the list keeps "Coming later" (Teacher now).
- `checkout-session` refuses a plan not in `BILLING_ON_SALE` (409), so the switch holds on the server too.

## 11. Secrets (Supabase secrets; names only)

`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`, `STRIPE_PRICE_TEACHER`,
`STRIPE_PRICE_CHOIR`, `APP_URL` (the production site), `BILLING_ON_SALE` (new). Set with `supabase secrets set`; local
values in `supabase/functions/.env` (ignored by git; `.env.example` lists the names). Test-mode values first; live values
only at launch. The secret check before every push (`scripts/secretcheck.sh`) already flags Stripe secret keys and webhook secrets;
restricted keys are to be added to it when building.

## 12. Database changes (one migration, 0013)

- `users`: `stripe_subscription_id text unique`, `subscription_status text`, `current_period_end timestamptz`,
  `cancel_at_period_end boolean not null default false`.
- The protection trigger (0006/0007) extended to these four.
- `billing_events` (§8).
- No change to the `subscription_plan` check. Backfill: none (no customers yet).

## 13. Test plan, no real key

On the local stack (Colima, `supabase start` from the main checkout), the slow proxy on where the app is involved.
- **stripe-mock** (`stripe/stripe-mock` in Colima, port 12111): the Stripe client takes `host`/`port`/`protocol` from
  test-only env (`STRIPE_API_HOST` etc., read only when set) so the Edge Function calls the mock. A placeholder test-mode key
  (stripe-mock accepts any test-mode-shaped key) in the local `.env` only. stripe-mock is stateless (fixtures): it checks our
  requests' shape and gives realistic answers; state is checked in our own database.
- **Webhooks signed locally**: a test-only webhook secret in the local `.env`; the test builds each event JSON, signs it
  with `stripe.webhooks.generateTestHeaderString({payload, secret})` (the library's own), posts it to
  `/functions/v1/api/billing/webhook`. For "retrieve the subscription fresh", the test points the client at a small
  local fake (a few lines, serving the subscription the test sets) instead of stripe-mock, where state matters.
- `scripts/billing-verify/stripecheck.js`, cases:
  1. checkout-session: 401 signed out; `APP_URL` unset → 503 (portal too); plan not on sale → 409; Teacher → 409; on
     sale → a URL; in the trial with ≥ 2 days left → `trial_end` at the trial's end, under 2 days → none; the idempotency
     key carries the plan (a double tap → one session; two plans in a minute → two sessions, no Stripe error); the customer saved with
     the service client (row checked); a second call reuses it; two at once → one customer; with an active plan → 409.
  2. Webhook signature: none / wrong secret / altered body / timestamp 10 min old → 400, row unchanged.
  3. Each event: `checkout.session.completed` + `subscription.created` (active) → plan set; `updated` to yearly → yearly;
     `past_due` → plan kept and the flag set (first time; a second `past_due` keeps the first time), `active` again →
     cleared; an old `invoice.payment_failed` delivered after `invoice.paid` (subscription `active`) → the flag stays
     clear; `unpaid` → null;
     `cancel_at_period_end` → plan kept, date stored; `deleted` → null; an unknown price → no plan, logged.
  4. Replay: the same event twice → processed once (`billing_events`), the row as after one.
  5. Out of order: `deleted` then an old `updated` → still null.
  6. A failure mid-processing → 500, then the retry processes it.
  7. protected-columns.js again (the four new columns included).
  8. The app (on the local stack): `/billing/plans` failing or slow → no price anywhere; on sale off → today's states
     unchanged (house's pricing checks); on sale → the amounts from `/billing/plans`; the button
     calls checkout (stubbed redirect), `?checkout=success` waits and then shows the plan set by a signed event; the
     failed-payment notice; "Manage plan" calls the portal.
- With the real key later (test mode): `smoke-test-billing.md` updated and run once by hand: a real Checkout with card
  4242…, the Stripe CLI forwarding webhooks, a cancel in the portal, a declined card (4000 0000 0000 0341) for the
  failed payment.

## 14. Before the key arrives, and after

Can be built now (all testable on the local stack with stripe-mock and locally signed events):
- Migration 0013; the fixed `checkout-session`; `portal`; `GET /api/billing/plans` and `BILLING_ON_SALE`; the webhook
  (fresh state, status rule, `billing_events`, the event list); the app's flow behind the server switch (default not on
  sale, so deploying it changes nothing for users); the failed-payment notice; "ends on" text in four languages;
  deleting the demo checkout; `stripecheck.js`; the updated `smoke-test-billing.md`.

Needs the user (in order):
1. Stripe account in **test mode**: the 3 products / 4 prices (§3) → their Price IDs.
2. Secrets set (test values): key, the four prices, `APP_URL`.
3. The webhook endpoint in the dashboard (`…/functions/v1/api/billing/webhook`, the six events of §4.4) → its signing
   secret → `STRIPE_WEBHOOK_SECRET`.
4. Portal settings (§5) and the failed-payment rules (§6) in the dashboard.
5. One manual test-mode run (§13, last item) together.
6. **Tax** decided before live mode (it depends on how the business is registered); off in test mode.
7. Live mode: the same products/prices, live secrets, live webhook; then `BILLING_ON_SALE=monthly,yearly,choir`.

The decisions are made: see "Review (5 December)" below.

## Review (5 December)

The user's review of this spec: **approved with changes**; no building yet (one thing to check with the user first).
Folded into the sections above.

Decisions:
- Buying during the trial: **(b)**, billed when the free days end; with under 2 days left, charged now (§7).
- Promotion codes: **allowed** in Checkout; none exist until created in the dashboard (§4.2).
- Proration: **Stripe's default** (§5).
- Retries exhausted: **cancel the subscription** (§6).
- Refunds: **by hand in the dashboard on request**; a full refund goes with "cancel immediately"; no refund promise in the
  app (§9).
- Tax: **off in test mode**; decided before live mode, as it depends on how the business is registered (§14).
- Amounts: **from Stripe via `GET /api/billing/plans`**; while unknown, no price is shown (§3, §10).
- Server-side gating: **out of scope** (the tools run in the browser); revisit if a feature ever costs us per use on the
  server (§2).

Fixes:
- The checkout idempotency key includes the plan (user, plan, minute): Stripe rejects a key reused with different
  parameters (§4.2, test §13.1).
- `payment_failed_at` follows the fresh subscription status, not event order: set (first time seen) while `past_due` or
  `unpaid`, cleared when `active` or `trialing`; an old `invoice.payment_failed` after `invoice.paid` doesn't set it
  (§4.4, §6, test §13.3).
- `APP_URL` unset on the server: checkout and portal answer 503 instead of sending people to localhost (§4.2, §5,
  test §13.1).
