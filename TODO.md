# TODO — TailorLoop

Legend: `[ ]` open, `[x]` done (`- [x] ~~task~~ (YYYY-MM-DD, agent)`), `[~]` waiting on the owner. Context: [`CONTEXT.md`](CONTEXT.md).

## Round 1 (done)
- [x] ~~Compare 20 candidate ideas against the deadline, reuse and blueprint; pick TailorLoop, dictation-first~~ (2026-11-29, claude)
- [x] ~~Draft Activity 01 idea (372 words), 02 prompt (602), 03 impact (339) with a sourced tailor count~~ (2026-11-29, claude)
- [x] ~~Register the new entry and submit Round 1~~ (2026-11-29, owner)

## Round 2 build (closes 30 Nov 2026)
- [x] ~~Scaffold: Vite/React/TS, pinned deps, npm cache on D:, ports 5181/8791~~ (2026-11-29, claude)
- [x] ~~Domain core: numbers (Tamil/Tanglish/English, fractions), dates, glossary, extractor, corrections, stages, read-back~~ (2026-11-29, claude)
- [x] ~~20 synthetic orders + 8 corrections as fixtures; 35 tests; eval script~~ (2026-11-29, claude)
- [x] ~~Server proxy for Saaras speech-to-text and Bulbul TTS; key stays on the server~~ (2026-11-29, claude)
- [x] ~~UI: home with day counts, hold-to-speak, review card, order view with stages and history, typed fallback~~ (2026-11-29, claude)
- [x] ~~Fix: stale-order overwrite on quick successive changes; save lock on review~~ (2026-11-29, claude)
- [x] ~~Copy Sarvam key into `.env`; Bulbul → Saaras round trip; fix Tamil weekdays, "Ravi கை", ordinals; flag bare-day dates~~ (2026-11-29, claude)
- [x] ~~Vercel functions (`api/`) and `vercel.json` (bom1, microphone allowed)~~ (2026-11-29, claude)
- [x] ~~Create public repo TentacioPro/tailorloop and push~~ (2026-11-29, claude)
- [x] ~~Round 2 plan: submission checklist, demo script, deck outline~~ (2026-11-29, claude)
- [x] ~~Markdown filesystem: AGENTS, CONTEXT, TODO, LOG, specs~~ (2026-11-29, claude)
- [x] ~~Tablet and desktop layouts: two columns from 768 px (capture left, record right), drawn icons instead of emoji, hover/touch states, safe areas; Vercel web-interface-guidelines fixes~~ (2026-11-29, claude)
- [x] ~~UI/UX audit with impeccable, hallmark, unslop, taste and Vercel guidelines; fixes for contrast, spacing scale, tap targets, discard confirm, copy (docs/UI_AUDIT.md)~~ (2026-11-29, claude)
- [x] ~~Garments not in the list (“garment sherwani”, learned from saved orders); review card without form controls (tap a value to start a correction); tablet/desktop as data views (table, filters, desktop list + detail pane)~~ (2026-11-29, claude)
- [~] Owner: hold the button and speak 3 orders at http://localhost:5181; note anything misheard
- [~] Owner: paste the "See all rules" text (repo requirements, deck sections, video rules)
- [x] ~~Pitch deck: 12 slides as a Slides artifact (https://claude.ai/artifact/CGA9aHksvK1z6jsqZ4MCDW), source in `docs/deck/`; previewed at 1920×1080, fonts loaded, nothing past the margins~~ (2026-11-29, claude)
- [~] Owner: fill deck placeholders ([YouTube link], [live link], [₹__ per order]), then export the PDF from the deck's Share menu; check against "See all rules"
- [~] Owner: record the demo video (≤ 3 min, YouTube public or unlisted) from the script
- [ ] Optional: deploy to Vercel (owner logs in; set `SARVAM_API_KEY` in project env); test on a phone over HTTPS
- [~] Owner: submit repo, video, deck and live link on the portal before it closes

## After Round 2
- [ ] Talk to 1–5 tailors: their words for garments and measurements, their stages, 2–3 real orders (consented, kept in `private/`)
- [ ] Run `npm run eval -- private/orders.json` on real transcripts; add repairs to `STT_REPAIRS` only from real evidence
- [ ] Notes grouping: attach fit notes to the right measurement only when the tailor says which
- [ ] Customer copy: optional summary the customer can keep (share sheet), with consent
- [ ] Reminder for trials and deliveries (local notification)
