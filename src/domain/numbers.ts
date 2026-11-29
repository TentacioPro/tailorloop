/**
 * Finds numbers in spoken Tamil / Tanglish / English text.
 * Handles digits ("34", "34.5"), English words ("thirty four"), Tanglish Tamil ("muppathi naalu"),
 * Tamil script ("முப்பத்தி நாலு"), and fractions ("arai", "kaal", "mukkal", "half", "and half").
 */

export interface NumSpan {
  value: number;
  start: number; // token index, inclusive
  end: number; // token index, exclusive
  text: string;
}

const UNITS: Record<string, number> = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
  // Tanglish
  onnu: 1, ondru: 1, oru: 1, rendu: 2, irandu: 2, moonu: 3, munu: 3, naalu: 4, nalu: 4, naangu: 4,
  anju: 5, ainthu: 5, aaru: 6, aru: 6, ezhu: 7, elu: 7, ettu: 8, onbathu: 9, ombodhu: 9,
  pathu: 10, padhu: 10, pathinonnu: 11, pathinoru: 11, pannendu: 12, panirendu: 12,
  pathimoonu: 13, pathinaalu: 14, padhinaalu: 14, pathinanju: 15, pathinaaru: 16, pathinezhu: 17,
  pathinettu: 18, pathonbathu: 19,
  // Tamil script
  "ஒன்று": 1, "ஒண்ணு": 1, "இரண்டு": 2, "ரெண்டு": 2, "மூணு": 3, "மூன்று": 3, "நாலு": 4, "நான்கு": 4,
  "அஞ்சு": 5, "ஐந்து": 5, "ஆறு": 6, "ஏழு": 7, "எட்டு": 8, "ஒன்பது": 9, "பத்து": 10,
  "பதினொன்று": 11, "பன்னிரண்டு": 12, "பதிமூணு": 13, "பதினாலு": 14, "பதினைந்து": 15,
};

const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  irupathu: 20, irubathu: 20, irupathi: 20, irubathi: 20,
  muppathu: 30, mupathu: 30, muppathi: 30, mupathi: 30,
  naarpathu: 40, narpathu: 40, naarpathi: 40, narpathi: 40,
  aimbathu: 50, ambathu: 50, aimbathi: 50, ambathi: 50,
  arubathu: 60, arupathu: 60, arubathi: 60,
  "இருபது": 20, "இருபத்தி": 20, "முப்பது": 30, "முப்பத்தி": 30, "நாற்பது": 40, "நாற்பத்தி": 40,
  "ஐம்பது": 50, "ஐம்பத்தி": 50, "அறுபது": 60,
};

const FRACTIONS: Record<string, number> = {
  half: 0.5, arai: 0.5, "அரை": 0.5,
  quarter: 0.25, kaal: 0.25, kal: 0.25, "கால்": 0.25,
  mukkal: 0.75, mukal: 0.75, "முக்கால்": 0.75,
};

const CONNECTORS = new Set(["and", "um", "point"]);

export function normalizeToken(t: string): string {
  // \p{M} keeps Tamil vowel signs (e.g. the final "ு" in "நாலு"); trailing dots are dropped.
  return t.toLowerCase().replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, "");
}

export function tokenize(text: string): string[] {
  const raw = text
    .replace(/([0-9])([a-zA-Z஀-௿])/g, "$1 $2") // "34inch" -> "34 inch"
    .replace(/([a-zA-Z஀-௿])([0-9])/g, "$1 $2")
    .split(/[\s,;:!?/]+/)
    .map(normalizeToken)
    .filter(Boolean);
  // keep ordinals together: "12 th" -> "12th"
  const out: string[] = [];
  for (const t of raw) {
    if (/^(st|nd|rd|th)$/.test(t) && out.length && /^\d{1,2}$/.test(out[out.length - 1])) out[out.length - 1] += t;
    else out.push(t);
  }
  return out;
}

function wordValue(tok: string): { kind: "unit" | "tens" | "frac" | "digit"; value: number } | null {
  if (/^\d+(\.\d+)?$/.test(tok)) return { kind: "digit", value: parseFloat(tok) };
  if (tok in TENS) return { kind: "tens", value: TENS[tok] };
  if (tok in UNITS) return { kind: "unit", value: UNITS[tok] };
  if (tok in FRACTIONS) return { kind: "frac", value: FRACTIONS[tok] };
  return null;
}

/** Scan tokens and return every number expression with its token span. */
export function findNumbers(tokens: string[]): NumSpan[] {
  const out: NumSpan[] = [];
  let i = 0;
  while (i < tokens.length) {
    const w = wordValue(tokens[i]);
    if (!w) {
      i++;
      continue;
    }
    const start = i;
    let value = 0;
    if (w.kind === "frac") {
      // a bare fraction: "arai inch"
      value = w.value;
      i++;
    } else {
      if (w.kind === "tens") {
        value = w.value;
        i++;
        const next = tokens[i] ? wordValue(tokens[i]) : null;
        if (next && next.kind === "unit" && next.value < 10) {
          value += next.value;
          i++;
        }
      } else {
        value = w.value;
        i++;
      }
      // trailing fraction: "34 arai", "34 and half", "34 point 5" handled as digits already
      let j = i;
      while (j < tokens.length && CONNECTORS.has(tokens[j]) && tokens[j] !== "point") j++;
      const frac = tokens[j] ? wordValue(tokens[j]) : null;
      if (frac && frac.kind === "frac") {
        value += frac.value;
        i = j + 1;
      } else if (tokens[i] === "point" && tokens[i + 1] && /^\d$/.test(tokens[i + 1])) {
        value += parseInt(tokens[i + 1], 10) / 10;
        i += 2;
      }
    }
    out.push({ value: Math.round(value * 100) / 100, start, end: i, text: tokens.slice(start, i).join(" ") });
  }
  return out;
}

/** Spoken form for read-back: 34.5 -> "34 arai" (Tanglish) */
export function spokenNumber(n: number): string {
  const whole = Math.floor(n);
  const frac = Math.round((n - whole) * 100) / 100;
  const fracWord = frac === 0.5 ? " arai" : frac === 0.25 ? " kaal" : frac === 0.75 ? " mukkal" : frac ? `.${String(frac).split(".")[1]}` : "";
  return `${whole}${fracWord}`;
}
