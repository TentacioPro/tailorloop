# LOG — TailorLoop (append-only)
<!-- One row per completed work unit. Format: | YYYY-MM-DD | agent | spec | did | files | gate | -->

| Date | Agent | Spec | Description | Files | Gate |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-11-29 | claude | idea | Compared 20 candidate ideas against the 30 Nov deadline, reusable code and the voice blueprint; picked Tailor Trial Loop as a hold-to-speak app (avoids live-call turn-taking problems) | – | – |
| 2026-11-29 | claude | round1 | Drafted Activity 01/02/03 texts; tailor count from Data For India analysis of PLFS (~11 million, ~71% women, ~99% informal) | docs/ROUND1_SUBMISSIONS.md, docs/wordcount.py | PASS word limits 372/602/339 |
| 2026-11-29 | owner | round1 | Registered the entry and submitted Round 1; Round 2 unlocked | portal | – |
| 2026-11-29 | claude | 001 | Scaffolded the app: domain core (numbers, dates, glossary, extractor, corrections, stages, read-back), IndexedDB store, AudioWorklet recorder, Sarvam proxy, UI (home, review, order view) | src/, server/, tests/, scripts/ | PASS 35 tests, eval 20/20, tsc, build |
| 2026-11-29 | claude | 001 | Browser test found and fixed two bugs: "advance" took the preceding number; a stage change on a stale order copy wiped a trial change (now functional updates + save lock) | src/domain/extract.ts, src/App.tsx, src/ui/*.tsx | PASS browser flow, DB consistent, 0 console errors, 0 overflow 390/768/1440, impeccable [] |
| 2026-11-29 | claude | 001 | Copied Sarvam key into .env (git-ignored); Bulbul → Saaras → card round trip; fixed Tamil weekday with joining consonant, "Ravi கை" split, "12th" tokenising; bare-day dates flagged for checking; 3 real transcripts added as fixtures | src/domain/*.ts, scripts/roundtrip.ts, tests/fixtures/orders.json | PASS 38 tests, eval 23/23 (261/261), round trip 3/3 |
| 2026-11-29 | claude | 001 | Added Vercel functions and config; committed and created public repo TentacioPro/tailorloop | api/, vercel.json | PASS tsc, tests, build; no .env tracked |
| 2026-11-29 | claude | round2 | Round 2 plan with submission checklist, 3-minute demo script and 4-section deck outline; markdown filesystem (AGENTS, CONTEXT, TODO, LOG, specs) | docs/ROUND2_PLAN.md, *.md, specs/ | – |
| 2026-11-29 | claude | round2 | Built the 12-slide pitch deck as a Slides artifact (problem, who and how many, flow, why voice, speech-to-card example, what is built, what real STT taught us, evidence and what is not proven, fallbacks, launch plan, close); preview at 1920x1080 with fonts loaded found one slide 24 px past the margin, fixed | docs/deck/project/, https://claude.ai/artifact/CGA9aHksvK1z6jsqZ4MCDW | PASS preview: 12/12 slides inside margins |
