# TailorLoop: Round 2 plan (closes 30 Nov 2026)

Theme: **Livelihoods and small business**. Brief: one core flow that works end to end by voice.

## What we submit
| Item | Status | Owner |
|---|---|---|
| 1. Code on GitHub (public) | Committed locally (`6507276`); repo not created yet | Claude, on your OK |
| 2. YouTube demo (public or unlisted, ≤ 3 min) | Script below | You record; Claude preps |
| 3. Pitch deck (PDF) | Outline below; exact required sections to confirm from "See all rules" | Claude drafts, you review |
| 4. Live link (optional bonus) | Vercel functions ready (`api/`, `vercel.json`); needs your Vercel login and `SARVAM_API_KEY` set there | You deploy, or Claude via CLI once logged in |

## Before recording
- Hold the button and speak 3 real orders into the mic yourself (not yet done; only Bulbul-voiced audio has been tested).
- Ideally ask one tailor to say one order. Even one real voice is strong evidence.

## Demo video script (≤ 3 min)
| Time | Shot | Say / show |
|---|---|---|
| 0:00–0:20 | Notebook with scribbled measurements | The problem: numbers in a notebook, fit wishes in memory, trial changes written over old numbers. ~11 million custom tailors in India. |
| 0:20–0:35 | App home on a phone | One screen: today's trials and deliveries, one big button. |
| 0:35–1:10 | Hold and speak: "Priya blouse chest 34 waist 30 sleeve 11 konjam loose trial Friday delivery 12th" | Card fills; Tamil read-back plays. |
| 1:10–1:30 | Say "sleeve 11 illa 12" | Only sleeve changes. "Not saved" until Save. |
| 1:30–1:55 | Show a misheard date flagged "check the date" | Nothing is guessed; unclear values are questions. |
| 1:55–2:25 | Open the order: "waist half inch loose", then "ready" | History shows 30 → 30.5; stage moves to Ready; original kept. |
| 2:25–2:45 | "Inniki enna?" | Day brief read aloud in Tamil. |
| 2:45–3:00 | Close | Data stays on the phone, no audio kept. Next: pilot with tailors in Tamil Nadu. |

## Deck outline (4 sections, as NammaKural's)
1. **Problem and solution**: the notebook problem; the voice flow in 4 steps; why voice (hands busy, customer present).
2. **Who and how many**: ~11 million custom tailors, ~71% women, ~99% informal (Data For India, PLFS); start in Tamil Nadu.
3. **How it works, dependencies and fallbacks**: Sarvam Saaras (speech-to-text) and Bulbul (Tamil read-back); deterministic parser; typed fallback for every field; data on the phone. What we learned from real transcripts (digits, "Ravi கை", "4" for "naalaikku") and how the app handles it.
4. **Launch plan and how we'd know**: 5 tailors for 4 weeks; targets from Round 1 (under 60 s to a confirmed card, ≥ 95% fields right after read-back, ≥ 70% of orders still logged after 3 weeks); main risk: habit and trust.
