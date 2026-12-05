// GUARD.md part c: the timeline phonetrack.py builds the phone's voice on, dumped from the scratch build's page (the
// same build guardvoice.js runs): the Alto part on the rehearsal timeline (songTimeline(): Entrance & Cutoff, Memory),
// the Alto notes Arena schedules (with its transpose), the chord length, Rhythm's tempos and its default tempo.
// Usage: VOX_BACKEND=local NODE_OPTIONS=--require=scripts/localBackend.js node scripts/guard-verify/timeline.js <out.json> [--ref scratch/guard]
const fs = require('fs'), C = require('../design-verify/common');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
(async () => {
  const b = await C.chromium.launch();
  try {
    const { page } = await C.openPage(b, { dir: C.buildDir(arg('--ref') || 'scratch/guard') });
    await C.clearOverlays(page);
    const tl = await page.evaluate(() => { const s = songTimeline();
      return { chordDur: s.chordDur, lead: s.parts.Alto, hparts: { Alto: SONG.parts.Alto.notes.map(m => m + (harmonyTransposeShift || 0)) }, rbpm: RHYTHM_BPM, rtempo: rhythmTempo, songTempo: SONG.tempo }; });
    fs.writeFileSync(process.argv[2], JSON.stringify(tl, null, 1));
    console.log(`${process.argv[2]}: chordDur ${tl.chordDur} s, Alto ${tl.lead.map(n => n.midi).join(' ')}, Arena Alto ${tl.hparts.Alto.join(' ')}, rhythm ${tl.rbpm[tl.rtempo]} bpm`);
  } finally { await b.close(); C.cleanup(); }
})().catch(e => { console.error(e); process.exit(2); });
