# Paddle: spec (no code yet)

Branch `spec/paddle` from `spec/stripe` 4cf6495. **Replaces STRIPE.md as the plan** (user, 2026-12-29); STRIPE.md stays for its
survey of what exists (§1–§2), which is still true. No billing code until the user has reviewed this.

The decisions (user, 2026-12-29):
- **Payments: Paddle (Paddle Billing)**, paid out to the user's Indian bank account. Not Stripe. Paddle doesn't support the DR
  Congo, for sellers or buyers.
- **Supabase Pro** when plans go on sale; the keep-alive until then.
- **Day 21: unchanged.** After the 21 days only subscribers use the paid tools, with the "not on sale yet" message until
  payments open.

Sources: Paddle's developer docs, help pages and legal pages as read on 2026-12-29 (links at the end), STRIPE.md, the code at
master 7c89f90, the production database (0 Stripe customer ids and 0 plans on 15 accounts: nothing to migrate).
**[sandbox]** marks what the docs don't settle: checked in Paddle's sandbox before the code relies on it.

## 0. Read first: what could stop this

1. **Where the seller operates.** Paddle's page says it is "unable to support suppliers **operating from**" the countries on its list,
   the DR Congo among them. The country of the bank account settles the payout, not this. Verification asks for the seller's home
   address, date of birth, and the business's legal name and address. **Ask Paddle in writing before anything is built**, giving
   the real situation: Paddle may suspend an account and hold its money if it was misled (seller terms 8.4).
2. **Buyers in the DR Congo can't pay.** Nor in Mali, the Central African Republic, Zimbabwe, South Sudan, Somalia, Sudan, Libya,
   Haiti, Russia, Belarus, Iran, Syria, Cuba, Venezuela, Myanmar, Nicaragua, Yemen, Afghanistan and North Korea. After day 21
   a singer there has no way to keep the paid tools. §12, decision 1.
3. **The address.** Paddle approves each domain a checkout opens on, and asks that the seller own and operate it.
   `voxcoach.pages.dev` is a name under Cloudflare's domain. Nothing read says it's refused; a domain of our own is the safer
   application, and would also end the "new address, lost recordings" problem for good. §12, decision 2.
4. **The fee**: 5% + $0.50 a payment (Paddle's pricing page). Monthly at $9.99: $1.00, 10% (about $8.99 left, before tax if
   prices include it). Yearly at $79: $4.45. Payouts are monthly, from $100 up; a $15 SWIFT fee may apply for some countries.

## 1. What Paddle is, and what we therefore don't build

Paddle is the **merchant of record**: legally the buyer buys from Paddle, which resells VoxCoach. So Paddle does, and we must not
build:

| Paddle does it | So in VoxCoach |
|---|---|
| Works out, charges, files and pays sales tax/VAT/GST everywhere | No tax code, no tax ids. STRIPE.md's "tax before live" is replaced by one setting: prices include tax or not (§12, decision 3) |
| Invoices, receipts (emailed with a PDF at each payment), credit notes for refunds | No invoices or receipts. The seller terms **forbid** sending our own invoice to a buyer |
| Emails: receipt, the trial is ending, the payment failed (up to 4, with a card-update link), subscription cancelled | No billing emails. The app shows notices only (§6) |
| Retries failed cards (up to 7 times), then cancels | No retry code |
| Local currencies at checkout, and local ways to pay | The app shows the USD price; the checkout shows the buyer's |
| First-line billing support, refund requests (paddle.net), disputes | A link, no refund form. Paddle may refund **without asking us** (§9) |
| An online withdrawal button for EU buyers | Nothing |

Ours: who has which plan, and what it opens.

## 2. Carried over from STRIPE.md's review, piece by piece

| Decided (STRIPE.md) | With Paddle | Changed? |
|---|---|---|
| The plan is set server-side only, from the provider's current state, not from the event | Every subscription event → `GET /subscriptions/{id}` → write that | Same |
| Status rules | §4 | Fewer statuses; same rule |
| Repeat safety: `billing_events`, unprocessed → 500 → retry | `event_id` (evt_…) is the key | Same |
| Order safety: read fresh | The same, **plus** Paddle's `updated_at` compared before writing (§4) | Stronger |
| Idempotency key user+plan+minute | Paddle's docs show no idempotency keys: an open checkout is remembered and reused (§3) | **Replaced** |
| `BILLING_ON_SALE` list, enforced on the server | Same | Same |
| Billed when the free days end; under 2 days left: charged now | A trial length on the price of that one checkout (§7) | Same result, other means |
| Promotion codes allowed, none exist | Checkout setting on; none created | Same |
| Proration: the provider's default | **Paddle has no default**: each change names its mode (§5) | **To confirm** (decision 4) |
| Plan switching in the portal | **Early access only**, behind a waiting list (§5) | **Changed** (decision 4) |
| Cancel at period end, in the portal | The portal's only behaviour | Same |
| Retries exhausted → cancel | Paddle's own default: after 30 days, or a day before the next billing date if sooner | Same |
| Refunds by hand, no promise in the app | By hand in Paddle's dashboard; Paddle can also refund; and Paddle **requires a public refund policy** | **Changed** (§9) |
| `APP_URL` unset → 503, never localhost | It's the page the checkout opens on (§3) | Same |
| Amounts from the provider, none shown while unknown | `GET /prices` through `/billing/plans` | Same |
| Teacher refused until on sale; server gating out of scope | Same | Same |

## 3. Products, prices and checkout

| plan | product | price | secret holding the price ID (`pri_…`) | on sale at launch |
|---|---|---|---|---|
| `monthly` | VoxCoach Individual | $9.99 / month | `PADDLE_PRICE_MONTHLY` | yes |
| `yearly` | VoxCoach Individual | $79 / year | `PADDLE_PRICE_YEARLY` | yes |
| `teacher` | VoxCoach Teacher | $29 / month | `PADDLE_PRICE_TEACHER` | no |
| `choir` | VoxCoach Choir/Studio | $79 / month | `PADDLE_PRICE_CHOIR` | yes |

No trial on these prices; quantity fixed at 1 (minimum and maximum 1). Site and catalogue prices must match (Paddle checks).

```
Plans → POST /api/billing/checkout {planId} → {transactionId} → Paddle.js opens the checkout over our page
                                                  Paddle → POST /api/billing/webhook (signed)
                                                     → GET the subscription → the user's row (service role)
        the app: GET /api/me until the plan shows, up to ~20 s
```

**The route** (user JWT). In order:
1. `APP_URL` or a Paddle secret unset → 503. Plan not in `BILLING_ON_SALE` → 409. The row already has an entitled subscription →
   409, and the app opens "Manage plan".
2. Customer: the row's `paddle_customer_id`, else `POST /customers` with the auth email and `custom_data: {supabase_user_id}`.
   Paddle allows one customer per email and answers 409 `customer_already_exists`. **Then we don't adopt that customer**
   unless its `custom_data.supabase_user_id` is this user: VoxCoach's sign-up doesn't confirm emails, so an account's email
   doesn't prove whose it is, and adopting would show one person another's invoices. Such a checkout goes on without a
   customer; Paddle asks for the email.
3. An open checkout for this user, plan and free-days figure, under an hour old (`billing_checkouts`, one row per user, locked)
   → the same `transactionId` again. So a double tap gives one checkout.
4. `POST /transactions`: the item (§7), the customer, `custom_data: {supabase_user_id, plan_id}`, `checkout.url = APP_URL`.

**In the page:** Paddle.js (from Paddle's CDN, as Paddle requires) is loaded only when someone buys, or when the address has
`?_ptxn=…`: Paddle's own emails and links open the checkout that way on the **default payment link**, which must be set or no
transaction can be created. `Paddle.Initialize({token})` with the public client-side token from `/billing/plans`;
`Paddle.Checkout.open({transactionId, settings: {locale, theme, allowLogout: false}})`. French, Spanish and Turkish are
offered. On `checkout.completed`: "Confirming your payment", `/me` every 2 s up to 20 s, as in STRIPE.md §4.6. The browser's
word never sets a plan.

**What the browser can fake:** the client-side token is public, so anyone can open a checkout with any of our **catalogue**
prices and any `custom_data`. So the plan never comes from the transaction's `custom_data`, only from what was paid for:
- the price ID is one of the four → that plan;
- else the price is `type: custom` (only our API key can make those), its own `custom_data.plan_id` names a plan, and its product
  and billing cycle are that plan's → that plan;
- else no plan, logged.
A faked user id can only buy a plan *for* somebody.

## 4. The webhook

`POST /api/billing/webhook`, one destination per environment. Events: `subscription.created`, `.updated` (Paddle says this covers
every later change), `.past_due`, `.canceled`, and `adjustment.created` / `.updated` (§9).

**Signature** (`Paddle-Signature: ts=…;h1=…`): HMAC-SHA256 of `ts + ":" + the raw body` with the destination's secret, compared in
constant time with **every** `h1` (Paddle may send two while a secret rotates). Raw body before any JSON parse. Paddle's SDKs
allow 5 s of clock difference; **ours 60 s**, because a cold start plus a retry can pass 5 s and the event id already stops a
replay. Bad or old → 400, nothing written. Web Crypto, no SDK needed.

**Handling:**
1. Insert `event_id` into `billing_events`; already processed → 200.
2. `GET /subscriptions/{id}`. The user: the subscription's `custom_data.supabase_user_id` (copied by Paddle from the
   transaction), else by `paddle_customer_id`.
3. Which subscription counts: the row's own; or another one that is entitled while the row's isn't. **An event about any other
   is recorded and changes nothing**: a cancelled Paddle subscription can't be revived, so someone who comes back has a new one,
   and a late event about the old one must not take the new plan away. Two entitled at once (two tabs): the first stays, the
   second is flagged in `billing_events` for a refund by hand.
4. Write only if Paddle's `updated_at` is not older than the row's `paddle_updated_at` (two events handled at the same moment).
5. Mark processed, 200. Any failure → 500, and Paddle tries again: live up to 60 times over about 2 days; **sandbox only 3 times
   in about 2 minutes**.

Paddle wants 200 **within 5 seconds**: the call to Paddle gets 3 s, then 500 and the retry.

| Paddle status | Plan | `payment_failed_at` |
|---|---|---|
| `trialing`, `active` | the price's plan | cleared |
| `past_due` | kept | set if empty |
| `paused`, `canceled` | null | unchanged |

`scheduled_change` with action `cancel` → `subscription_ends_at` = its `effective_at`, access until then; no scheduled change →
null. (Stripe's `incomplete` and `unpaid` don't exist here.)

**Missed events:** Paddle advises a regular check. Ours costs no job: when the app opens billing (`GET /api/billing/status`) and
the row says entitled but its period ended over a day ago, the server reads the subscription again.

## 5. Managing, cancelling, changing plan

- `POST /api/billing/portal` → `POST /customers/{id}/portal-sessions` with the subscription id: a signed-in link, made fresh each
  time, to Paddle's portal (cancel at period end, card, invoices). Only when the Paddle customer's `custom_data` is this user
  (§3); otherwise the portal's ordinary address, where Paddle emails a sign-in link. No customer → 404.
- "Your plan ends on <date>" while `subscription_ends_at` is set, as in STRIPE.md §5.
- **Changing plan.** Customers can do this in Paddle's portal only through *product collections*, which is early access with a
  waiting list. Recommended: our own small route, `POST /api/billing/change {planId}` → `PATCH /subscriptions/{id}` with the
  new price, `proration_billing_mode: prorated_immediately`, `on_payment_failure: prevent_change`, after showing the amount
  from Paddle's preview. Between a monthly and a yearly price Paddle allows only `prorated_immediately`, `full_immediately` or
  `do_not_bill`, so Stripe's "on the next invoice" isn't available.
  Not offered while `trialing` (Paddle bars most changes then), `past_due`, or once a cancellation is scheduled.
- Paddle's cancellation survey (Retain) shows by default in the portal: leave it, no discount offers.

## 6. A failed payment

As STRIPE.md §6: access continues while `past_due`; a quiet notice on Home and Plans, at most one toast a day, button → the portal.
Settings in Paddle → Retain → Payment recovery: retries on, emails on, card update in the customer portal, **Cancel** at the end
(all defaults); in-app recovery notifications off (ours does it).

## 7. The free days

The app's own 21 days stay: `trial_start_date`, no card at sign-up, no Paddle object.

Buying during them = billed when they end. In Paddle a trial belongs to a **price**, so the server sends that checkout its own
price: the plan's catalogue price as Paddle returns it (product, amount, currency, cycle, tax mode, country overrides) plus
`trial_period: {interval: day, frequency: N}` and `custom_data: {plan_id}`. N = the whole days left, rounded **up**, never above
21. Under 2 days left, or after day 21: the ordinary price ID, charged now (Stripe's 2-day minimum doesn't exist here; the
user's rule is kept).
- Paddle counts N days from the moment of paying, so the first charge falls up to a day after the free days end: the singer's
  favour.
- The subscription is `trialing` until then, and Paddle emails before it ends.
- **[sandbox]** The renewal keeps this price; the discount field, `/change` and the price's own `custom_data` behave with it.

## 8. What switches off "not on sale"

As STRIPE.md §10. `GET /api/billing/plans` (public) → `{onSale, prices, clientToken, environment}`; amounts from
`GET /prices`, cached a few minutes; no key or an error → `onSale: []`, no price shown. `checkout` refuses a plan not listed.
Turning sales off again stops new checkouts; subscribers keep theirs.

## 9. Refunds

- **Ours stay by hand**, on request, in Paddle's dashboard; a full refund goes with **cancel immediately**. Never paid back
  directly by us (seller terms 10.1). Live refunds up to $400 are approved automatically once the account is verified and the
  balance covers them.
- **What's new:** buyers can ask Paddle itself. Paddle may refund at its discretion within 14 days, and must where the law says
  so (EU/EEA/UK/Switzerland/Turkey/Israel 14 days, again after a free trial ends; Korea/Brazil/China/Canada 7; Singapore 5). The
  money comes out of our balance.
- So a refund can arrive that we didn't make. Paddle's policy says access ends with a refund; the docs don't say the
  subscription is cancelled by it **[sandbox]**. Until known: an approved full refund (`adjustment.updated`) is recorded in
  `billing_events` with "check the subscription"; nothing is cancelled automatically. If Paddle doesn't cancel it, the
  proposal is that our webhook does.
- Paddle requires a public refund policy (branch `docs/legal`). The app's own texts still promise nothing beyond that page.
- Disputes: Paddle contests them; up to $20 (or £/€20) each to us.

## 10. Secrets (names only) and the database

Supabase secrets: `PADDLE_ENV` (`sandbox` or `live`), `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`, `PADDLE_CLIENT_TOKEN` (public by
design; kept here so changing environment is one place), `PADDLE_PRICE_MONTHLY`, `PADDLE_PRICE_YEARLY`, `PADDLE_PRICE_TEACHER`,
`PADDLE_PRICE_CHOIR`, `APP_URL`, `BILLING_ON_SALE`. An API key that doesn't match `PADDLE_ENV` (sandbox keys contain `_sdbx`) →
503. The key's permissions: customers, transactions, subscriptions, portal sessions (write); prices and adjustments (read).
`scripts/secretcheck.sh` learns Paddle's key and webhook-secret shapes before the first one exists. The `STRIPE_*` names go
from `.env.example`.

Migration 0013:
- `users`: `paddle_customer_id text unique`, `paddle_subscription_id text unique`, `subscription_status text`,
  `current_period_end timestamptz`, `subscription_ends_at timestamptz`, `paddle_updated_at timestamptz`; all six under the
  0006/0007 protection trigger. `stripe_customer_id` (empty on every account) stays, unused; dropped in a later migration.
- `billing_events (id text primary key, type, subscription_id, note, received_at, processed_at)` and `billing_checkouts (user_id
  primary key, plan, trial_days, transaction_id, created_at)`: service role only (RLS on, no policies).

In the code: `billing.ts` rewritten, `npm:stripe` removed, the demo checkout deleted, plain `fetch` to Paddle.

## 11. Test plan

**A. No account needed** (local stack). `scripts/billing-verify/paddlecheck.js` with a small local fake of Paddle's API (base URL
from a test-only variable, ignored when `PADDLE_ENV=live`) and events signed with a test-only secret:
1. Checkout: signed out 401; `APP_URL` or key unset, or key and environment mismatched, 503; not on sale and Teacher 409; already
   subscribed 409; double tap → one transaction; 20, 2 and 1 days left and after day 21 → the right price or trial length; an
   email that already belongs to another Paddle customer → not adopted.
2. Signature: missing, wrong secret, altered body, 61 s old → 400 and the row unchanged; two `h1`, one right → accepted.
3. Every status in §4's table; a scheduled cancel set, then removed; unknown price → no plan; a custom price claiming `choir` on
   the Individual product → no plan; `custom_data` on the transaction claiming another plan → ignored.
4. The same event twice; out of order; two at once; a late cancel of an old subscription after a new one; two live
   subscriptions; Paddle slow (over 3 s) → 500, and the retry succeeds.
5. Portal: own customer → session; someone else's → the ordinary address. Change plan: allowed only when `active`.
6. `protected-columns.js` with the six new columns. 7. The app: not on sale → today's screens unchanged (house's pricing
   checks); plans endpoint down → no price; on sale → real amounts; the payment notice; "ends on"; four languages.

**B. Paddle's sandbox** (free account at sandbox-vendors.paddle.com; test cards; no website approval needed), run together with the
user, the webhook aimed at a **test** Supabase project or a tunnel to the local stack, never at production:
1. Buy each plan with 4242 4242 4242 4242: plan set, receipt email. Declined card 4000 0000 0000 0002: nothing set.
2. Buy with free days left → `trialing`, the right end date; move the billing date close (Paddle's minimum is 30 minutes) → `active`.
3. 4000 0027 6000 3184 (works once, then declines) → `past_due`, the notice, card updated → cleared.
4. Cancel in the portal → "ends on"; cancel now → plan gone; buy again → new subscription; replay the old cancel → plan stays.
5. Refund (sandbox approves every 10 minutes): does the subscription end? → settles §9.
6. Change Monthly → Yearly → Choir; a discount code; French, Spanish, Turkish; dark.
7. Webhook simulator: created, renewed, paused, resumed, cancelled; and how long our answer takes (the 5 s limit).

**C. Live, once:** one real purchase by the user, refunded and cancelled the same day.

## 12. Decisions for the user

1. **Singers in countries Paddle can't sell to.** (a) They meet the wall on day 21 like everyone, with an honest line ("Payment
   isn't available in your country yet"); (b) their free access continues. **Recommended: (a)**; it keeps the day-21 rule. Another
   payment provider for the region would be a separate project.
2. **A domain of our own before applying to Paddle?** Recommended: yes (§0.3). It's a yearly cost, and moving later means a second
   approval.
3. **Tax in the price?** Recommended: **included**. $9.99 is what the singer pays everywhere, and tax comes out of our share (with
   20% VAT, about $8.33 before the fee). Otherwise tax is added at checkout and the price seen in the app isn't the price paid.
4. **Changing plan:** our own route with immediate proration (recommended), or launch without it (cancel, then buy the other plan
   when the period ends).

## 13. Order of work

Before any code: **Paddle's answer to §0.1**, then the user's review of this spec and the four decisions.
1. Sandbox account (user) → the sandbox questions answered by hand (§7, §9), in an hour or so of clicking; this spec corrected.
2. Built with everything off (`BILLING_ON_SALE` empty): 0013, the routes, the webhook, the app's flow, `paddlecheck.js`. Users see
   no change.
3. Sandbox run (B).
4. The legal pages live and linked, the pricing page corrected, a contact address (branch `docs/legal`) → Paddle's website and
   account review.
5. Live: products and prices again (nothing copies over from sandbox), live secrets, webhook, default payment link, recovery
   settings. **Supabase Pro.** Test C. Then `BILLING_ON_SALE=monthly,yearly,choir`.

## Links read (2026-12-29)

- Supported countries: https://www.paddle.com/help/start/intro-to-paddle/which-countries-are-supported-by-paddle
- Domain review: https://www.paddle.com/help/start/account-verification/what-is-domain-verification
- Refund policy, seller terms, buyer terms: https://www.paddle.com/legal/refund-policy, /legal/terms, /legal/buyer-terms
- What can't be sold: https://www.paddle.com/help/start/intro-to-paddle/what-am-i-not-allowed-to-sell-on-paddle
- Payouts: https://www.paddle.com/help/manage/get-paid/when-and-how-do-i-get-paid
- Under https://developer.paddle.com/: webhooks/about/signature-verification, webhooks/about/respond-to-webhooks,
  build/subscriptions/provision-access-webhooks, build/trials/create-trial, build/trials/extend-activate-change-date-trials,
  build/transactions/bill-create-custom-items-prices-products, build/transactions/default-payment-link,
  build/customers/integrate-customer-portal, build/subscriptions/customer-portal-upgrades-downgrades,
  build/subscriptions/replace-products-prices-upgrade-downgrade, build/retain/configure-payment-recovery-dunning,
  build/transactions/create-transaction-adjustments, build/go-live-checklist, sdks/sandbox
