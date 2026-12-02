# Release L follow-ups, step 5 (2026-12-03): the second-tap audit and test-only repairs

Branch test/repairs-l (from master 73bd866). Local stack, slow proxy on. No app change.

## (a) A second tap while a toggle tool is starting (report only, no fixes)

scripts/stopcheck/secondtap.js: per tool, tap Start, tap again 40 ms later ("natural") or 300 ms later with the
start's first await held 1.5 s ("held": initAudio; openRegisterInput for Live Feedback); then a stop tap, a start
tap, a stop tap. Log: scripts/release-l/logs/step5-*/secondtap.log (the JSON line has every sample).

- **Natural (40 ms, nothing held): all ten were already running at the second tap**, so it stopped them cleanly. With
  audio warm, the window is under 40 ms; it opens when the await is slow (first use, AudioContext resume, the
  permission prompt, a slow register input).
- **Held (1.5 s):**
  - **Breath, Live Feedback: one start**, the stop tap stops it, a later tap starts it again.
  - **Stay in Key, Emotional Singing, Karaoke, Entrance & Cutoff, Harmony Memory, Choir Bosses, Chaos Mode, Tempo/Key
    Ladder: both starts go through** (two singingSession calls; two backing pads for the first three).
  - Sound is not doubled: 32 sources (pad tools) and 41-44 (choir tools), the same as a single start (the second
    playBackingPad / playChoir replaces the first).
  - One stop tap stops everything: 0 sounding, the vocal-load session ended, the tool off. Not stuck: the next tap
    starts it normally.
  - Vocal load is not counted twice: vlSidecar is generation-guarded (the second call ends the first session).
  - By reading the code (not measured): Stay in Key (and Emotional and Karaoke by the same pattern) run their analysis
    loop twice per frame after a double start, and the second start resets the counters. Harmony Memory and the
    challenges run two requestAnimationFrame chains, so each note's frames are sampled twice (both chains stop when
    the run ends). **The Entrance & Cutoff trainer leaks an audio ticker**: the second start overwrites
    timingTrainer.stopTicker, so the first start's AudioWorklet ticker is never disconnected. After the stop it
    returns at once on every tick, but it stays connected until a reload, and each double start adds one.

## (b) Test-only repairs

- **persist.js line 128's TypeError:** the script's days are UTC (S4 starts 23:59Z). Since release C the checkpointer
  counts a session on the device's local day (vocal-load-store.js dayOf = localDayOf). On this IST Mac, S4 wrote on
  another day and r.writes[0] was undefined. Fix: process.env.TZ = 'UTC' at the top. 101/0 with the Mac on IST
  (TZ=Asia/Kolkata).
- **batch2/batch3a reading the gauge at 3 s:** the harness now keeps, page-side, the gauge's last reading taken once the
  session is ready (vlRun.ready) while the feature runs, and judges "the gauge moved" on that. It doesn't wait, so a
  feature's own timing (stopAfter) is unchanged. A first, blocking version moved Breath's 8 s stop to about 10 s and
  broke "feature result identical" (step5-holdday/5s/).
  - Shown with every day read held 2 s (step5-holdday/): master's harness fails Tuner and Breath (0.0000% → 0.0000%,
    0.2043% → 0.2043%); the repaired one passes 53/0 (ready at 5.5-6.8 s, read up to 8 s).
  - Full runs on the repaired harness (step5-final/): batch2 150/0, batch3a 169/0.
- **Why the misses came:** besides the slow proxy, release C's switch-day read. While the device's local date and the
  UTC date differ (18:30-24:00 UTC on an IST Mac), every session start reads both days one after the other
  (vlFetchDayOnce: vlSwitchKey → sw.other). That is two slow answers before the session is ready. Seen in the
  holdday logs (day=2026-12-03, then day=2026-12-02, same `since`). It's existing behaviour; noted only.
