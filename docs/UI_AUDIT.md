# UI/UX audit — 2026-11-29

TailorLoop's three screens (home, review card, order page) were checked with each installed design skill, at 390, 768 and 1440 px, in light and dark. Synthetic orders only; no real tailor or device.

## What each skill checked and found

| Skill | How it was run | Found | Outcome |
| :--- | :--- | :--- | :--- |
| impeccable 4.12 | `detect` on `src` and on the running URL; `audit` playbook (a11y, performance, theming, responsive, integrity) | "Not saved" pill 2.34:1 in light mode (fails AA); focus ring and mark 2.74:1 (under 3:1); placeholders 4.2:1; History toggle 32 px tall; cream background flagged as a generic AI palette | Fixed all except the cream background (kept: it is the chosen paper-and-chalk world, see below) |
| hallmark 2.0 | `sloplint` static tier over CSS, TSX and `index.html` (render tier needs puppeteer, not installed) | Buzzword "unlocks"; one colour literal outside tokens; 25 spacing values off the 4 px scale; no `overflow-x: clip`; middle-dot titles; muted word inside a heading; no meta description | Fixed. Left: the "Hallmark stamp" (marks Hallmark-built pages, not this one) and "same input recipe on 6 selectors" (consistent inputs are right for a form-heavy app) |
| unslop | `references/signs.md` walked by hand | Decorative dot on the idle speak button; middle-dot meta strings; off-scale spacing. No gradients, glows, emoji, tracked caps or hype copy left | Fixed. Recording dot kept: it pulses only while the mic is live |
| design-taste-frontend | `copy-lint` on the screens' copy; layout `check.mjs` | Copy: "unlocks" (FAIL), "Priya" as a default-cast name (WARN). Layout checker crashed: it expects a marketing page built from its own kit | Fixed "unlocks". "Priya" kept: a common Tamil name, fits the users. Layout check not applicable to an app |
| web-design-guidelines (Vercel) | Rules in `references/command.md` against `src/` | No hover states; no `touch-action`; one theme-color for both schemes; straight quotes in hints; input ids with spaces; no autocomplete on free-text inputs; Discard drops a spoken order with no confirm | Fixed. Not adopted: Title Case for buttons (conflicts with hallmark and unslop sentence case), URL state (single-screen local app) |

## Contrast after fixes (computed from the OKLCH tokens)

| Pair | Light | Dark |
| :--- | ---: | ---: |
| Body text on paper | 14.90 | 15.19 |
| Muted text on panel | 6.36 | 6.46 |
| "Not saved" pill | 5.29 | 5.76 |
| Focus ring and mark on panel | 6.19 | 7.18 |
| Primary button text | 8.48 | 7.11 |
| Error text | 5.84 | 6.05 |

## Decision kept against a finding

- **Cream page background.** impeccable flags warm off-white as a reflex. Here it is the brief's world: pattern paper, indigo ink and tailor's chalk. It stays, and dark mode is a separate indigo-night palette.

## Not verified

- A real phone or tablet, a real touch gesture on hold-to-speak, landscape orientation.
- Hallmark's render tier and taste's layout gate (tooling not available for an app page).
- A screen reader pass.

## Follow-up the same day: owner review

- **Native form controls were unstyled** (select chevrons, a clipped “+ measurement” select). The audit above checked contrast, spacing and tap size but did not look at the controls themselves, and it should have. The review card no longer uses inputs or selects: values are tappable and start a correction (“sleeve ”), which is spoken or typed. The two remaining text boxes (command line, search) are fully styled.
- **Garments not in the list** had no way in. Now “garment sherwani” keeps the words; saved orders teach the app the word.
- **Tablet and desktop** were treated as a bigger phone. They are now data views: a table with trial and delivery columns, filter chips with today's counts, and on desktop a list beside a sticky detail pane. Capture stays one tap away under the list.

