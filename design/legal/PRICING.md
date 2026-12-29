# What the pricing page must show

Not built: a list for the release that opens sales. The Plans page today is `#panel-pricing` in `deploy/index.html`.

## Needed for Paddle's review, and for buyers

1. **What VoxCoach is**, in a sentence, for someone who has never opened it.
2. **Each plan on sale**: name, price, currency (USD), how often it's billed, what it includes. Prices equal to Paddle's catalogue; the app takes
   them from Paddle (PADDLE.md §8).
3. **"Renews automatically until you cancel. Cancel any time."** beside the buttons.
4. **Tax**: "Price includes tax" or "plus tax where it applies" [DECIDE: PADDLE.md decision 3; suggested: included], and "shown in your own
   currency at checkout".
5. **The free days**: "21 days free, no card. Buy during them and you're charged when they end" (straight away with under 2 days left).
6. **Paddle**: "Payments are handled by Paddle, our reseller and Merchant of Record."
7. **Links**: Terms, Privacy, Refunds, Contact. Also in the page's normal navigation (You → Settings), and visible **signed out**.
8. Where Paddle can't sell, an honest line instead of a checkout that fails (PADDLE.md decision 1).

A review (or a visitor) that isn't signed in must be able to see all of this: check that Plans opens without an account.

## What the page says today that must change

| Today | The problem | Suggested |
|---|---|---|
| Monthly: "Everything from your 21-day trial, unlimited" | **Not true.** The free days include Choir World (Your Choir, Harmony Memory, Bosses…) and the Teacher page; Monthly and Yearly don't (`hasChoirWorldAccess`, `hasTeacherAccess`) | "Every solo tool, song and Vocal World game, and the choir mixer. Choir World is in the Choir plan." |
| Yearly: "2 months free vs. Monthly" | Understated: 12 × $9.99 = $119.88, so $79 saves $40.88, about 4 months | "Save 34% (about 4 months)" |
| Yearly: "~$6.60/mo" | $79 / 12 = $6.58 | "about $6.58 a month" |
| Choir: "Pre-separated licensed track catalog" | **Not true.** The app has three pieces, all our own (Demo Hymn, Autumn Requiem, Velvet Hour), played by its synthesiser. "Licensed" also invites Paddle to ask for the licences | "Original choir pieces, each part on its own" |
| Choir: "Unlimited singers", "Flat rate, no per-seat pricing" | A plan belongs to **one account**. Nothing lets a choir's singers join it, so 30 singers can't use it on their own devices | [DECIDE] "For a choir leader, or one singer working on parts", or build group access before selling this plan |
| Teacher: $29, "Up to 20 students", reports, assignments | Not on sale; what's typed on the Teacher page isn't saved | Hide it, or keep the name and "Coming later" without price and promises |
| "Your Day 1 clip … stored only on this device" | README.md, item 1 | Fix the app |

The Choir plan at $79 a month is the one to think about most: as it stands, it's the Choir World tools for a single account.

These lines exist in four languages each.
