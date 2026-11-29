# TailorLoop: Round 1 texts (drafted 29 Nov 2026)

Separate individual entry. Paste each block into its activity. Word counts are checked by `docs/wordcount.py`.

Source for the size figure: Data For India's analyses of PLFS data ("The neighbourhood tailor", "The rise of custom tailoring"): about 11–12 million custom tailors in India, about 71% women, about 99% informal.

---

## Activity 01 — Idea (50–500 words)

```text
The problem:
A neighbourhood tailor takes measurements with a tape in one hand and a chalk in the other, while the customer explains how they want the blouse, kurta or shirt to fit. The numbers go into a worn notebook or onto a scrap of paper; the fit wishes ("konjam loose", "sleeve 2 inch kammi", "neck deep vendam") mostly stay in memory. At the trial, changes are scribbled over the old numbers. Weeks later nobody can tell what was agreed, which change was asked for, or whether the delivery date moved. The result is re-stitching, arguments at delivery, missed festival deadlines and lost customers.

Who has it, where and how often:
India has roughly 11 million custom tailors, about 71% of them women, almost all working informally from homes and small shops. Each handles several orders a day and several trials a week, with peaks before Deepavali, Pongal, weddings and school reopening. We start with tailors in Tamil Nadu who speak Tamil and Tanglish.

The voice-first product:
TailorLoop is a voice notebook for one tailor's orders, built for Wispr Flow voice input.
Step 1: While measuring, the tailor just speaks: "Priya, blouse, chest 34, waist 30, sleeve 11, konjam loose, trial Friday, delivery 12th." TailorLoop fills an order card: customer, garment, each measurement, fit notes, trial and delivery dates.
Step 2: It reads the card back in Tamil, number by number, in front of the customer. Either of them can correct any field by voice ("sleeve 11 illa, 12"). Nothing is saved until the tailor confirms.
Step 3: At the trial, the tailor says what changed ("waist half inch loose pannu"). TailorLoop records it as a change on top of the original, with the date, and never overwrites other measurements.
Step 4: The order moves through clear stages: measured, cutting, trial, alteration, ready, delivered. Each morning the tailor can ask "inniki enna trial, enna delivery?" and hear the day's list.

Why voice comes first:
The tailor's hands are full with tape, chalk and cloth, and the customer is standing right there. Typing breaks the fitting and most tailors won't type measurements on a phone. Speaking is how they already work; TailorLoop turns that speech into a record both sides heard and agreed.
```

---

## Activity 02 — Prompt (80–800 words)

```text
Act as an expert voice-AI and frontend engineer and build a working mobile-first web app called "TailorLoop": a voice notebook that turns a tailor's spoken measurements and fit notes into confirmed order cards, tracks each order through its stages, and records trial changes without losing the original. Built for Wispr Flow voice input.

Your users and their languages:
Neighbourhood tailors in Tamil Nadu, mostly women working from home or small shops, many not comfortable typing. They speak Tamil, Tanglish (Tamil with English words like "chest", "sleeve", "loose", "trial") and some Indian English. They say numbers in Tamil or English, often with fractions ("muppathi naalu and half", "34.5", "arai inch"). Customers are present during measuring and trials.

The voice flow, step by step:
Step 1 (New order by voice):
- Home screen shows today's trials and deliveries and one large "Speak" button. No forms up front.
- The tailor holds the button and speaks the whole order in one go, e.g. "Priya, 98xx phone, blouse, chest 34, waist 30, shoulder 14, sleeve 11, neck 7 deep, konjam loose, trial Friday, delivery December 12".
- The app extracts: customer name, optional phone, garment type, a list of measurements (name, value, unit), fit notes, trial date, delivery date, advance paid. Unknown words stay as notes; nothing is invented.
- Only if something essential is missing (garment or at least one measurement) does it ask one short question.

Step 2 (Read-back and confirm):
- The app shows the order card with each field large and readable, and reads it back in Tamil at a calm pace, grouping digits clearly.
- The tailor or customer can correct one field by voice ("sleeve 11 illa 12") or by tapping it. A correction changes only that field.
- The card is saved only when the tailor says "seri, save" or taps Save. Show "not saved" clearly until then.

Step 3 (Trial changes):
- From an order, the tailor speaks changes ("waist half inch loose", "sleeve 1 inch short pannu"). Each change is stored as a new entry with old value, new value, date and who asked, shown as a history under the field. The original measurement is never overwritten.

Step 4 (Stages and daily brief):
- Each order moves through Measured → Cutting → Trial → Alteration → Ready → Delivered by voice ("Priya blouse ready") or by tap.
- "Inniki enna?" reads out today's trials and deliveries; overdue orders are flagged.
- Search by customer name by voice.

Noise, accents, mixed languages and misheard input:
- Shops have sewing-machine noise, fans and street sounds. Use push-to-talk so the machine noise never starts a turn.
- Normalise Tamil and English number words, fractions and units (inch, cm, "arai", "kaal") into numbers; keep the spoken text alongside the parsed value.
- If a number is unclear or outside a sensible range for that measurement, highlight it and ask about that one field only.
- Never guess a customer name or date; ask.
- Keep garment and measurement names in a small editable list so local terms (ravikkai, choli, salwar, pavadai) map to the same fields.

Enough detail to build:
React + TypeScript single-page app, mobile-first, large touch targets, Tamil and English UI toggle, works on a cheap Android phone. Speech-to-text and Tamil TTS through a pluggable provider (e.g. Sarvam), with a typed fallback. Store orders locally (IndexedDB) with export, so a tailor's data stays on their phone. Data model: Customer, Order (garment, stage, dates, advance), Measurement (name, value, unit, spoken_text), Change (field, old, new, date, note). Include 20 sample spoken orders and trial changes as test cases with expected cards.
```

---

## Activity 03 — Impact (50–500 words)

```text
Who benefits, and roughly how many:
India has about 11 million custom tailors (Data For India analysis of PLFS data), around 71% of them women and almost all informal, working from homes and small shops. We start with Tamil- and Tanglish-speaking tailors in Tamil Nadu. Their customers benefit too: every order involves at least one customer who wants the fit they asked for, on the day it was promised.

What changes compared with today:
Today measurements live in a notebook or on scraps of paper, fit wishes live in memory, and trial changes are written over old numbers. Disputes at delivery are one person's memory against another's, and missed or redone orders cost the tailor time, cloth and customers.
With TailorLoop the tailor keeps measuring with both hands and simply speaks. The order card is read back in Tamil in front of the customer and saved only after both agree. Trial changes are added as history instead of overwriting, so the tailor can show exactly what was asked and when. Each morning the tailor hears the day's trials and deliveries, so fewer dates slip during festival rush.

How you'd know it worked:
1. Capture speed: median time from start of speaking to a confirmed order card is under 60 seconds, against typing or writing it out.
2. Accuracy: at least 95% of spoken measurements are captured correctly after read-back, and fewer than 1 in 10 fields need a correction, measured on real orders from pilot tailors.
3. Fewer redos and disputes: pilot tailors report fewer re-stitching jobs and delivery arguments over four weeks, compared with the four weeks before.
4. Retention: pilot tailors still log at least 70% of their new orders in TailorLoop after three weeks.

The main risk:
Habit. Tailors already have a system that roughly works, and a single misheard number that slips through would cost their trust. We reduce this with push-to-talk, number-by-number read-back, nothing saved without confirmation, and a typed fallback for every field. We will validate with a few tailors before building more.
```
