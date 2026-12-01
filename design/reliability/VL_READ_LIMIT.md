# VL_READ_LIMIT: a time limit on the vocal-load start

Release L (design/reliability/RELEASE_L.md), on branch `fix/l` with the Your Choir fix; app only, not merged or deployed
until the user says. The user's step is in design/reliability/STOPCHECK.md ("Step 2", part 2), verbatim.

## The problem

`vlStart` (deploy/index.html) opens a session on the first frame and then waits for `vlDrain()` and
`vlFetchDay(day)` (GET /me/vocal-load?day=…, up to three reads) before the session exists: `r.session` and its
checkpointer `r.cp` are built in the `.then` once the answer is in (or with the error path's defaults when it fails).
Until then every frame waits in `r.buffer`, in memory only. `apiFetch` has no time limit, so if the read hangs, nothing
reaches the outbox (`vlOnHidden` needs `r.ready`), and if the tab closes meanwhile that singing is lost. A slow read
(5.1 s on production, STOPCHECK) also delays the session's finish by as long.

## The change (deploy/index.html only)

1. **A cache of the last good day read, per user.** `vlSessionsCache = {uid, sessions}`: the `sessions` (the server's
   last 5 qualifying sessions, any day: they are what `computeBaseline` takes) from the last successful `vlFetchDay`
   answer for this user. Written where that answer arrives: in `loadVocalLoadToday` (one line after its read; nothing
   else in it changes) and in `vlStart`. Kept in memory only (a reload reads again on load). Another user's cache is
   never used (checked by uid).

2. **The 10 s limit.** `vlStart` sets a timer of `VL_START_LIMIT_MS = 10000`. If the session isn't ready when it fires,
   the session is built from what the device has, once:
   - `prior`: `vlDay.load` when `vlDay.day` is the session's day, else 0 (what the error path does today);
   - baseline: `VocalLoad.computeBaseline(cache.sessions, saved range)`, the saved range being progress's
     lowestMidi/highestMidi as now, so the load is computed exactly as it would be with the server's answer when the
     cache holds the same sessions; with no cache for this user, `computeBaseline([], saved range)`, the error path
     as it is now.
   Building is one function, `vlBuild(r, st, how)`, guarded by `r.ready` (the flag): whichever of the timer and the
   answer comes first builds the session; the other can't build it again. The buffered frames are then pushed, and a
   session already ended (`r.ending`) is finished, as today.

3. **A late answer** (the session was built at the limit and the read answers afterwards):
   - while the session is still running (`vlRun === r`): it updates only `r.prior`, the day's total shown with it,
     never the baseline or the session. The answer's load already counts this session at its latest checkpoint
     (pending in the outbox, or confirmed, which `vlFetchDay` waits for and reads again), so
     `r.prior = max(0, st.load − r.written)`, `r.written` being the load of this session's last checkpoint written;
     the gauge shows `r.prior + the session's load so far`. To make that possible the shown percentage is computed as
     `(r.prior + st.load) / budget` in `vlPush` instead of the session's own `percentOfDay` (the same number when
     `r.prior` hasn't changed: `percentOfDay` is `(priorLoadToday + load) / budget` with `priorLoadToday = r.prior`);
   - once the session has finished: ignored (the total was settled at its finish; the next read, on the next session
     or reload, brings the server's figure).
   The answer's sessions still go to the cache.

4. Unchanged: `loadVocalLoadToday`'s behaviour, the outbox (deploy/vocal-load-store.js), the engine
   (deploy/vocal-load.js), the server. A read that answers within 10 s behaves exactly as now.

## Checks (local stack, slow proxy on; scripts/vl-read-limit/)

The slow proxy's `hold()` (scripts/localBackend.js, from STOPCHECK) holds one GET /me/vocal-load?day.

- **a) the read held forever:** a session started with its read held never answers: the session is ready by 10 s
  (r.ready, built "limit"), its checkpoints reach the outbox, and the tab closed at 12 s (beforeunload → the hidden
  checkpoint) delivers the session after a reload (the row on the server, its active seconds). On master the same
  case loses the session (no row): shown for contrast.
- **b) the same recorded singing, a normal read vs the 10 s fallback from the cache:** the baseline built at the limit
  from the cache equals the one built from the server's answer, and the same recorded frames (captured from the normal
  session) give the same session load through both.
- **c) a read answering at 12 s:** one session (one session id written, one finish), not two; the shown total moves
  to the server's figure when the answer comes (r.prior updated, the gauge with it), and the finished total counts
  the session once.
- **c2 (added) a read answering at ~18 s, after this session wrote a checkpoint** (a 6 s pause): the answer's load
  already holds that checkpoint, so the shown prior is the other session's load alone (`st.load − r.written`), and the
  finished total equals the server's day total. vlFetchDay's own re-reads (a checkpoint confirmed while the held read
  was out) put the answer ~3 s after the held read itself.
- **d) unchanged against master**, master and the branch in the same run: stopcheck (fixed), batch3c, the vocal-load
  checks (verify, persist, outbox, pilot, batch1, batch2, batch3a, batch3b, hearme), warm-up entries, bootcheck, each
  run from the branch's checkout and from a master worktree; scores4b and live (design-verify/scores.js and live.js,
  which compare `--base master` with the branch themselves).
