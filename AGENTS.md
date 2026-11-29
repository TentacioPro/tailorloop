# AGENTS.md — `D:\TailorLoop` (Scaler × Wispr Flow: Build for Bharat, individual entry)

Mission: build **TailorLoop**, a voice notebook for neighbourhood tailors. The tailor speaks an order while measuring (Tamil, Tanglish, English); the app turns it into an order card, reads it back, saves only after confirmation, and keeps trial changes as history. Theme: **Livelihoods and small business**.

## Timeline
- Round 1: done (texts in [`docs/ROUND1_SUBMISSIONS.md`](docs/ROUND1_SUBMISSIONS.md)).
- **Round 2: submit build by 30 Nov 2026** (code on GitHub, YouTube demo ≤ 3 min, pitch deck PDF, optional live link). Results 2 Dec; finale 13 Dec.
- Separate entry from NammaKural (`D:\NammaKural`, `D:\nammakural-studio`). Don't mix code or docs between them.

## Invariants
- **T1 Confirm before save.** Nothing is stored until the tailor confirms; the review card shows "Not saved" until then.
- **T2 Never invent.** Every value traces to the words it came from. Anything unclear becomes a question on the card (e.g. a date heard as a bare "4" is flagged "check the date").
- **T3 One field per correction.** A correction or trial change touches exactly one field and appends to history; the original is never overwritten. Updates always apply to the latest order (no stale copies).
- **T4 Data on the phone, no audio kept.** Orders live in IndexedDB with JSON export. Audio goes to speech-to-text and is dropped.
- **T5 No secrets or real customer data in git.** `.env` holds `SARVAM_API_KEY` (git-ignored). Fixtures are synthetic; real tailor recordings or orders go only in `private/` (git-ignored), with consent.
- **T6 Verified before "done".** Run `npm test`, `npm run eval`, `npm run build`; for UI changes also the impeccable check (`~/.claude/skills/impeccable/scripts/impeccable detect --json src` → `[]`) and a browser check at 390/768/1440 px with 0 console errors and 0 horizontal overflow. Say what was not verified (e.g. real microphone, real tailor).
- **T7 Disk.** C: is nearly full. Keep caches on D: (`.npmrc` sets the npm cache to `D:\TailorLoop\.cache\npm`).

## Markdown filesystem
- **Session start:** read [`CONTEXT.md`](CONTEXT.md) `## Now`, [`TODO.md`](TODO.md), and the tail of [`LOG.md`](LOG.md). Specs are in [`specs/INDEX.md`](specs/INDEX.md).
- `CONTEXT.md ## Now` stays at 25 lines or fewer.
- Tick format: `- [x] ~~task~~ (YYYY-MM-DD, agent)`. `LOG.md` is append-only: one row per completed work unit.
- New subsystems get a spec from [`specs/_TEMPLATE.md`](specs/_TEMPLATE.md).

## Run
```powershell
npm install
npm run server   # API on :8791 (reads .env)
npm run dev      # app on :5181
```
Ports 5181/8791 avoid NammaKural's 5173/8787.
