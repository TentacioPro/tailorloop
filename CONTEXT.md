# CONTEXT — TailorLoop

Updated: `2026-11-29` · Repo: https://github.com/TentacioPro/tailorloop (public, `main`) · Stack: Vite + React + TypeScript SPA, Node API proxy (`server/`, local) and Vercel functions (`api/`, deploy), Sarvam Saaras v4 code-mix speech-to-text and Bulbul v3 Tamil TTS, IndexedDB

## Now
- **Round 2 is open; build submission closes 30 Nov 2026.** Plan and demo script: [`docs/ROUND2_PLAN.md`](docs/ROUND2_PLAN.md). Deck: https://claude.ai/artifact/CGA9aHksvK1z6jsqZ4MCDW (source `docs/deck/`; placeholders for video link, live link, cost per order).
- **Built and working with typed input and Bulbul-voiced speech:**
  - hold-to-speak capture (AudioWorklet, 16 kHz WAV) → `/api/stt` → deterministic extractor → review card → save;
  - Tamil read-back; one-field corrections; trial changes kept as history; stages; "Inniki enna?" day brief; JSON backup;
  - garments not in the list by voice (“garment sherwani”), learned from saved orders; no form controls on the card;
  - phone is capture-first; tablet and desktop are data views (table, filters, desktop list + detail).
- **Evidence:**
  - 38 tests and eval 23/23 orders (261/261 fields);
  - 3 orders round-tripped Bulbul → Saaras → card correctly;
  - browser: 0 console errors, 0 overflow at 390/768/1440;
  - impeccable `[]`.
- **What real speech-to-text taught us:**
  - Saaras writes numbers as digits;
  - it keeps some Tamil words in Tamil script;
  - it split "ravikkai" into "Ravi கை" (repaired);
  - it heard "naalaikku" as "4" (now flagged "check the date").
- **Not verified:** a human speaking into the mic; any real tailor; deployed build on a phone over HTTPS.
- **Next:**
  1. Owner speaks 3 orders at http://localhost:5181.
  2. Paste the "See all rules" text so the deck sections match.
  3. Build the deck PDF.
  4. Record the demo (≤ 3 min).
  5. Optional Vercel deploy (needs owner login and `SARVAM_API_KEY` set in Vercel).
  6. Submit the form.

## Decisions
- Hold-to-speak, not a live call agent: sewing-machine noise can't start a turn, and none of the turn-taking problems from NammaKural apply.
- Deterministic parser first; an LLM may be added later only if its output passes the same validation.
- Data stays on the phone; no account, no server database.

## Links
[AGENTS.md](AGENTS.md) · [TODO.md](TODO.md) · [LOG.md](LOG.md) · [specs/INDEX.md](specs/INDEX.md) · [README.md](README.md) · [Round 1 texts](docs/ROUND1_SUBMISSIONS.md)
