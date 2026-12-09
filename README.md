# SpendKit — Your Money, Day by Day

A single-file web app that tracks daily spending the simple way: log every
rupee in about five seconds, watch the month add up, and finish December
inside your budget. Free, private, no signup, nothing uploaded.

**Live:** https://abhiramunni.github.io/spendkit/

## What it does

- **5-second quick-add** — type the amount, tap a category, add a word or
  two. One-tap ₹20 / ₹50 / ₹100 / ₹500 buttons for the spends you make
  most. No accounts, no bank link, nothing leaves your browser.
- **Month ledger card** — a budget ring shows how much of the month is
  gone, plus what is left, what that means per day for the days remaining,
  and your average day so far. All in plain words, not jargon.
- **The last 7 days** — a strip of day cards with totals and bars. Tap any
  day to see only that day's spends in the ledger.
- **Your ledger** — every spend grouped by day with running day totals and
  one-tap delete. A sample December (1–9 Dec) is included so the app makes
  sense on first open; remove the samples any time, your own entries are
  never touched.
- **Where it goes** — eight categories (Food, Groceries, Travel, Fun,
  Bills, Health, Shopping, Other) with spent-vs-guide bars and plain-words
  over-guide flags.
- **December at a glance** — a calendar heat grid. Darker squares are
  bigger spending days; tap any day to filter the ledger to it.
- **What December is telling you** — an auto-written summary: biggest
  category, biggest day, projected month-end at your current daily pace,
  how far that lands past the money left after fixed costs, and exactly
  how much a day to trim to close the gap.
- **Fixed costs** — rent, recharge, internet and subscriptions with
  paid/unpaid toggles. Paid ones count in your month total, so the number
  you see is honest.
- **Six money ideas** — the 50/30/20 rule, the one-week tracking habit,
  the ₹100 test, a subscription audit, pay-yourself-first, and why
  inflation matters (RBI household survey, Dec 2026: ~10% expected).
- **Your data, your call** — copy a month summary as text, remove sample
  entries, or erase everything with a two-tap confirm. Everything lives
  only in this browser's localStorage.

## The numbers in the sample month

Seeded December 2026 (1–9 Dec, 23 spends): day-to-day spending ₹4,406
(daily average ₹490); fixed costs ₹6,417 (₹6,298 paid, ₹119 to pay);
month total ₹10,704 of a ₹15,000 budget (71%, ₹4,296 left, ₹187 a day for
the 23 days remaining). Biggest category Groceries ₹1,340; biggest day
5 Dec ₹979. At ₹490 a day, day-to-day spending projects to about ₹15,190
by 31 Dec — roughly ₹6,607 past the ₹8,583 left after fixed costs.

## How it was built

Single self-contained `index.html` — no backend, no build step, no
framework. Fraunces + Inter from Google Fonts; two AI-generated
warm-editorial photos (`spendkit-hero.webp`, `spendkit-flatlay.webp`) with
slow Ken Burns drift; inline SVG icons only, no emoji. All state in
localStorage under the key `spendkit-v1`.

## QA

78/78 headless jsdom assertions pass (`qa-test.js`, run with Node):
seed totals, budget edit validation, add/delete round-trip, day-strip and
calendar filtering, category percentages, insight figures (projection,
gap, trim-per-day), fixed-cost toggles, copy summary, remove-samples and
erase-all flows, zero uncaught JS errors. `node --check` clean on the
extracted script.
QA re-verified live after publish: 78/78 jsdom assertions pass; live file byte-identical to local index.html.


## Files

- `index.html` — the whole app
- `spendkit-hero.webp` / `spendkit-flatlay.webp` — AI-generated photos
- `qa-test.js` — headless QA (jsdom)
- `favicon.svg`, `404.html`, `robots.txt`, `.nojekyll`, `LICENSE` (MIT)

## Privacy

No tracking, no analytics, no network calls except the Google Fonts
stylesheet. Your entries never leave your device.
