---
id: 001
title: Voice order core
status: active
effort: high
allowed_paths:
  - src/
  - server/
  - api/
  - tests/
  - scripts/
---
# 001 Voice order core

## Goal
A tailor holds one button, speaks an order, checks a card that is read back in Tamil, corrects any field by voice or touch, and saves. Saved orders move through stages, trial changes are recorded as history, and the day's trials and deliveries can be heard on request.

## Non-goals
- No live call agent, no turn-taking, no telephony.
- No server database or accounts; no customer messaging yet.
- No LLM in the save path (may be added later behind the same validation).

## Interfaces
- `extractOrder(text: string, ref?: Date): DraftCard` — `src/domain/extract.ts`
- `validateDraft(card) / isReady(card)` — completeness and range checks
- `parsePatch(text, ref?): Patch | undefined`, `applyPatch(order, patch, kind, now?)` — `src/domain/corrections.ts`; patches cover measurements, dates, and (as text) `name …` and `garment …`
- `learnGarment(key)`, `learnGarmentsFrom(orders)`, `garmentLabel(key)` — `src/domain/glossary.ts`. A garment not in the list is said as “garment sherwani”; the words are kept as the key. Once an order with it is saved, later orders recognise the word without “garment”. The learned list is derived from saved orders, so it lives on the phone and in backups.
- `parseStage(text)`, `setStage(order, stage, spoken)`, `dayBrief(orders, ref)` — `src/domain/stages.ts`
- `findNumbers(tokens)`, `tokenize(text)` — `src/domain/numbers.ts`; `parseDateTokens(tokens, ref)` — `src/domain/dates.ts`
- API: `POST /api/stt` (audio/wav → `{ transcript }`), `POST /api/tts` (`{ text, pace }` → `{ audio }`), `GET /api/health` (`{ speech }`)

## Invariants touched
T1 confirm before save, T2 never invent, T3 one field per correction, T4 data on the phone, T5 no secrets, T6 verified before done.

## Tempting but wrong
- Guessing a missing name, garment or date to make the card look complete.
- Accepting a bare day number as a date without asking ("naalaikku" was heard as "4").
- Applying a change to a copy of the order held by the UI (this wiped a trial change once).
- Adding STT repairs from imagination; add them only from real transcripts.
- Treating any unknown word as a garment. Only words after “garment/dress/item/udai” become one; an unknown second name word raises a question instead.
- A form for the review card. Values change by voice or typed command; tapping a value starts that command.

## Acceptance tests
- `npm test`: numbers, 23 sample orders, 8 corrections, one-field change with history, stages, day brief. **Met (46 passed, incl. 8 for new garments and name/garment corrections).**
- `npm run eval`: 100% fields on fixtures, no invented measurements, no false date flags. **Met (261/261).**
- `npx tsx scripts/roundtrip.ts`: Bulbul-voiced orders produce correct cards; only a genuinely misheard date is flagged. **Met (3/3).**
- Browser: typed order → correct → save → trial change + stage change both kept; 0 console errors; 0 overflow at 390/768/1440. **Met.**
- A person speaking 3 orders into the microphone gives correct cards after read-back. **Not yet.**
- Deployed build records and transcribes on a phone over HTTPS. **Not yet.**
