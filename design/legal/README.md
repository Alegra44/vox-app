# The pages Paddle's review looks at: drafts

Branch `docs/legal` from master 7c89f90, 2026-12-29. **Drafts for the user to review, not legal advice; not linked from the app and
not public pages yet.** English only.

- `TERMS.md`, `PRIVACY.md`, `REFUNDS.md`: the three pages.
- `PRICING.md`: what the pricing page must show, and what it says today that isn't true.

Every place to complete is marked **[FILL IN: …]** (a fact only the user has) or **[DECIDE: …]** (a choice, with a suggestion).
`grep -n 'FILL IN\|DECIDE' design/legal/*.md` lists them.

## Fix in the app before these pages are published

1. **The Day 1 clip and "Today's clip" leave the device.** The app says "recorded with your consent and stored only on this device".
   In fact `profile.day1AudioClip` / `todayAudioClip` (4 seconds of audio) go out with **every** profile save (`saveProfile`,
   `deploy/index.html:14648`, sends the whole profile). The server drops them (`USERS_PATCHABLE_COLUMNS`) and never stores them, and
   production holds no audio at all (checked 2026-12-29: 0 files, 0 clip rows, no audio in any profile or progress row). They also
   aren't stored on the device: they live in the open page and are gone after a reload, so the day-21 comparison can't work for
   almost anyone. The same save carries the Teacher page's student names, also dropped.
   **Fix (small, app only):** send only the fields the server accepts, and keep the two clips on the device as Studio's takes are.
   PRIVACY.md is written for **after** this fix; the sentence that depends on it is marked.
2. **There's no way to delete an account in the app.** "Erase my progress" clears range, streak, sessions, scores and history; it
   keeps XP and level, Journey days, achievements, warm-up count and the vocal-load sessions. The drafts promise deletion by
   email, done by hand. A "Delete my account" button would be better, and is its own piece of work.
3. **No contact address anywhere in the app.** Paddle asks for one reachable from the home page.
4. The pricing page's untrue lines (`PRICING.md`).

## What the user must fill in or decide

| What | Where |
|---|---|
| Legal name (sole proprietors: Paddle prefers the legal name in the Terms), or the company's name | all three |
| Postal address and country of establishment. It must be the real one, the same as given to Paddle | Terms, Privacy |
| Contact email. A new address for VoxCoach, not a personal one: it will be public | all three |
| Governing law and courts (follows from where the business is established: ask a lawyer) | Terms §12 |
| Minimum age (suggested 16; under 18 with a parent's agreement) | Terms §2, Privacy §8 |
| Our own refund window beyond Paddle's (suggested: 14 days, first payment, no questions) | Refunds |
| How fast an account is deleted on request (suggested 30 days) | Privacy §6 |
| Who can open the production data (today: only the user?) | Privacy §4 |
| Whether singers in the EU/UK are a market to serve: that can require a representative there, and a data-processing agreement with Supabase | Privacy §7 |
| The date they take effect | all three |

**Where to get advice first:** the governing law, the EU/UK question, and children. The rest is description.

## What Paddle asks of the site (read 2026-12-29)

- Terms, Privacy Policy and Refund Policy, reachable **from the site's navigation**; the legal or brand name in the Terms.
- What the product is, its main features, and prices that match the Paddle catalogue. HTTPS, live.
- A contact email or form reachable from the home page.
- The site must make clear that **Paddle is the reseller** (seller terms 9.2, 9.3).
- **The refund policy:** Paddle prescribes no wording and no minimum window that I found. It does set limits: the buyer's best
  right always wins (the law's, Paddle's, or ours); Paddle may refund on its own decision within 14 days whatever our page says; and
  refunds are always paid by Paddle, never by us directly. So a "no refunds" page would be untrue.
- The app sits behind a sign-in for most tools: Paddle may ask for a test account.

Sources: paddle.com help "Domain Review", the developer go-live checklist, /legal/refund-policy (31 March 2026), /legal/terms,
/legal/buyer-terms, and "What am I not allowed to sell". VoxCoach is software, which Paddle takes. Two categories it refuses to keep
clear of in wording: **medical advice** (so vocal load is described as a practice guide only) and **human coaching services**
("Coach" here is software).
