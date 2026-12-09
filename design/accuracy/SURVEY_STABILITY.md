# Score stability survey

Branch `survey/stability` from master 5e9ab5b (release M live). No app change. The step (user, 2026-12-09), verbatim:

> 2. SCORE STABILITY SURVEY (branch survey/stability from master; design/accuracy/SURVEY_STABILITY.md first). The same take scores differently run to run: Resonance ripple by up to 54, Voice Quality centroid by 6 Hz, Register Drills/Coach chest by 6, Live Feedback by 10 cents, plus Emotion Mode, Mirror, Rhythm, Scale Run and Performance Director's first note. A singer sees that too.
> - Each tool: the same take 10 times, with start offsets (0, 5, 11, 23 ms) and once with the CPU loaded; the spread of each value.
> - The cause per value: where the take starts against the analysis frames, dropped or late frames, a value sitting on a category boundary (chest/mix), anything random.
> - For each value that spreads more than 3 points (or 5 cents, 5 Hz, 10 ms): a fix and its spread after, with accuracy against the take's known truth no worse.
> A ranked list. No app change.

Standing rules from the same message: overnight, silent, no deploy, no production runs; AC power, caffeinate, the run
lock, time limits; a hard stop by 08:30 IST with the local stack stopped.
