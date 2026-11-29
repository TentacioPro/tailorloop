# TailorLoop

A voice notebook for neighbourhood tailors. The tailor speaks an order while measuring, in Tamil, Tanglish or English. TailorLoop turns it into an order card, reads it back, saves only after confirmation, and records trial changes as history instead of overwriting.

Built for the Scaler × Wispr Flow "Build for Bharat" hackathon. Round 1 texts: [`docs/ROUND1_SUBMISSIONS.md`](docs/ROUND1_SUBMISSIONS.md).

## Run it
```powershell
npm install
copy .env.example .env   # add SARVAM_API_KEY for voice; without it, typing works
npm run server           # API on http://localhost:8791
npm run dev              # app on http://localhost:5181
```

## How it works
| Step | Where |
|---|---|
| Hold to speak (AudioWorklet, 16 kHz WAV) | `src/audio/recorder.ts`, `src/ui/SpeakInput.tsx` |
| Speech-to-text and Tamil read-back via Sarvam (key stays on the server) | `server/sarvam.ts`, `server/index.ts` |
| Spoken text to order card, every value traced to the words it came from | `src/domain/extract.ts` |
| Tamil, Tanglish and English numbers and fractions (arai, kaal, mukkal) | `src/domain/numbers.ts` |
| Dates (Friday, velli, naalaikku, 12th, December 12) | `src/domain/dates.ts` |
| Local garment and measurement words, sensible ranges | `src/domain/glossary.ts` |
| Corrections and trial changes, one field at a time, with history | `src/domain/corrections.ts` |
| Stages and "Inniki enna?" day brief | `src/domain/stages.ts`, `src/domain/readback.ts` |
| Orders stored on the phone (IndexedDB), JSON backup | `src/store/db.ts` |

## Rules the code keeps
- Nothing is saved until the tailor confirms.
- No value is invented: anything not heard becomes a question on the card.
- A correction changes exactly one field; the earlier value stays in history.
- Every update applies to the latest order, so two quick changes never overwrite each other.
- No audio is stored. Orders stay on the phone unless exported.

## Checks
```powershell
npm test        # 38 unit tests: numbers, extraction on 23 sample orders, corrections, stages
npm run eval    # field accuracy on tests/fixtures/orders.json
npx tsx scripts/roundtrip.ts   # Bulbul speaks sample orders, Saaras transcribes, extractor builds cards (needs the API)
npm run build
```
20 sample orders are typed text; 3 (`s21`–`s23`) are real Saaras transcripts of Bulbul audio. The round trip showed that Saaras writes numbers as digits, keeps some Tamil words in Tamil script, split "ravikkai" into "Ravi கை", and heard "naalaikku" as "4" (now flagged for checking). They show the logic works, not accuracy on real tailors' speech. Real accuracy needs spoken orders from tailors (consented, kept out of git in `private/`), run through `npm run eval -- private/orders.json`.

## Not done yet
- Tested with real tailors and real speech.
- Notes are kept as said ("konjam loose"); they aren't yet tied to a specific measurement.
- Deploy (needs HTTPS for the microphone), demo video, Round 2 submission.

## Project docs
[AGENTS.md](AGENTS.md) (rules) · [CONTEXT.md](CONTEXT.md) (where things stand) · [TODO.md](TODO.md) · [LOG.md](LOG.md) · [specs](specs/INDEX.md) · [Round 2 plan](docs/ROUND2_PLAN.md)
