/**
 * Deterministic extractor: spoken order text -> DraftCard.
 * Every value carries the words it came from. Nothing is guessed: unknowns become issues.
 * An LLM pass can be added later for messy input, but its output must pass validateDraft().
 */
import { parseDateTokens } from "./dates";
import { FIT_WORDS, UNIT_WORDS, garmentKey, measureDef, measurementKey, toInches } from "./glossary";
import { findNumbers, tokenize, type NumSpan } from "./numbers";
import type { DraftCard, Issue, Measurement } from "./types";

export const TRIAL_WORDS = new Set(["trial", "trail", "fitting", "டிரையல்"]);
export const DELIVERY_WORDS = new Set(["delivery", "deliver", "kudukanum", "kodukanum", "தரணும்", "டெலிவரி"]);
const ADVANCE_WORDS = new Set(["advance", "munpanam", "முன்பணம்", "paid"]);
const PHONE_WORDS = new Set(["phone", "mobile", "number", "no", "போன்"]);
const NAME_STOP = new Set(["name", "customer", "per", "peru", "madam", "sir", "amma", "akka", "anna", "ku", "oda", "ok", "so"]);

function isKeyword(tok: string): boolean {
  return (
    !!garmentKey(tok) || !!measurementKey(tok) || TRIAL_WORDS.has(tok) || DELIVERY_WORDS.has(tok) ||
    ADVANCE_WORDS.has(tok) || PHONE_WORDS.has(tok) || tok in UNIT_WORDS || FIT_WORDS.includes(tok)
  );
}

/** Known speech-to-text splits seen in real Saaras output, joined back before parsing. */
const STT_REPAIRS: [RegExp, string][] = [
  // "ravikkai" heard as "Ravi கை". \b is ASCII-only, so use a letter/mark lookahead for Tamil.
  [/(?<![\p{L}\p{M}])ravi\s*(கை|kai)(?![\p{L}\p{M}])/giu, "ravikkai"],
];

export function extractOrder(text: string, ref: Date = new Date()): DraftCard {
  let repaired = text;
  for (const [rx, to] of STT_REPAIRS) repaired = repaired.replace(rx, to);
  const tokens = tokenize(repaired);
  const consumed = new Array(tokens.length).fill(false);
  const nums = findNumbers(tokens);
  const numAt = new Map<number, NumSpan>();
  for (const n of nums) numAt.set(n.start, n);
  const issues: Issue[] = [];
  const card: DraftCard = { measurements: [], notes: [], issues, transcript: text };
  const mark = (a: number, b: number) => { for (let k = a; k < b; k++) consumed[k] = true; };

  // 1. Phone: consecutive digit tokens totalling 10 digits.
  for (let i = 0; i < tokens.length; i++) {
    let digits = "";
    let j = i;
    while (j < tokens.length && /^\d+$/.test(tokens[j]) && digits.length < 10) digits += tokens[j++];
    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      card.phone = { value: digits, spoken: tokens.slice(i, j).join(" ") };
      mark(i, j);
      if (i > 0 && PHONE_WORDS.has(tokens[i - 1])) consumed[i - 1] = true;
      break;
    }
  }

  // 2. Dates: keyword followed by a date expression.
  for (let i = 0; i < tokens.length; i++) {
    const isTrial = TRIAL_WORDS.has(tokens[i]);
    const isDelivery = DELIVERY_WORDS.has(tokens[i]);
    if (!isTrial && !isDelivery) continue;
    const parsed = parseDateTokens(tokens.slice(i + 1), ref);
    consumed[i] = true;
    if (!parsed) {
      issues.push({ kind: "date_unclear", field: isTrial ? "trialDate" : "deliveryDate", message: `Didn't catch the ${isTrial ? "trial" : "delivery"} date` });
      continue;
    }
    const field = { value: parsed.date, spoken: `${tokens[i]} ${parsed.text}` };
    if (!parsed.exact) {
      issues.push({ kind: "date_check", field: isTrial ? "trialDate" : "deliveryDate", message: `Check the ${isTrial ? "trial" : "delivery"} date: heard only “${parsed.text}”` });
    }
    if (isTrial) card.trialDate = field;
    else card.deliveryDate = field;
    mark(i + 1, i + 1 + parsed.used);
  }

  // 3. Advance amount.
  for (let i = 0; i < tokens.length; i++) {
    if (!ADVANCE_WORDS.has(tokens[i])) continue;
    // prefer "advance 500"; fall back to "500 advance"
    const n =
      nums.find((x) => !consumed[x.start] && x.start === i + 1) ??
      nums.find((x) => !consumed[x.start] && x.end === i);
    consumed[i] = true;
    if (n) {
      card.advance = { value: n.value, spoken: `${tokens[i]} ${n.text}` };
      mark(n.start, n.end);
    }
  }

  // 4. Garment: first garment word.
  for (let i = 0; i < tokens.length; i++) {
    const g = garmentKey(tokens[i]);
    if (g && !consumed[i]) {
      card.garment = { value: g, spoken: tokens[i] };
      consumed[i] = true;
      break;
    }
  }

  // 5. Measurements: alias followed (or preceded) by a number, optional unit.
  for (let i = 0; i < tokens.length; i++) {
    const key = measurementKey(tokens[i]);
    if (!key || consumed[i]) continue;
    let n = nums.find((x) => !consumed[x.start] && x.start > i && x.start <= i + 3 && noKeywordBetween(tokens, i + 1, x.start));
    if (!n) n = nums.find((x) => !consumed[x.start] && x.end === i);
    if (!n) continue;
    let unit: "in" | "cm" = "in";
    let end = n.end;
    if (tokens[end] && tokens[end] in UNIT_WORDS) {
      unit = UNIT_WORDS[tokens[end]];
      end++;
    }
    consumed[i] = true;
    mark(n.start, end);
    const spoken = n.start > i ? tokens.slice(i, end).join(" ") : `${n.text} ${tokens[i]}`;
    if (card.measurements.some((m) => m.key === key)) {
      issues.push({ kind: "duplicate_measurement", field: key, message: `${key} was said twice; check which is right` });
    }
    card.measurements.push({ key, value: n.value, unit, spoken });
  }

  // 6. Name: leading words before the first keyword or number.
  const nameTokens: string[] = [];
  for (let i = 0; i < tokens.length && nameTokens.length < 2; i++) {
    const t = tokens[i];
    if (consumed[i] || isKeyword(t) || numAt.has(i) || /\d/.test(t)) break;
    if (NAME_STOP.has(t)) continue;
    nameTokens.push(t);
    consumed[i] = true;
  }
  if (nameTokens.length) {
    const name = nameTokens.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    card.customerName = { value: name, spoken: nameTokens.join(" ") };
  } else {
    issues.push({ kind: "name_unsure", field: "customerName", message: "No customer name heard" });
  }

  // 7. Notes: phrases around fit words that weren't used above.
  for (let i = 0; i < tokens.length; i++) {
    if (!FIT_WORDS.includes(tokens[i]) || consumed[i]) continue;
    let a = i;
    while (a > 0 && a > i - 2 && !consumed[a - 1] && !isHardKeyword(tokens[a - 1])) a--;
    let b = i + 1;
    while (b < tokens.length && b < i + 3 && !consumed[b] && !isHardKeyword(tokens[b]) && !numAt.has(b)) b++;
    // Keep the phrase as said; guessing which measurement it belongs to proved wrong on real speech.
    card.notes.push(tokens.slice(a, b).join(" "));
    mark(a, b);
  }

  validateDraft(card);
  return card;
}

function isHardKeyword(tok: string): boolean {
  return !!garmentKey(tok) || !!measurementKey(tok) || TRIAL_WORDS.has(tok) || DELIVERY_WORDS.has(tok) || ADVANCE_WORDS.has(tok);
}

function noKeywordBetween(tokens: string[], a: number, b: number): boolean {
  for (let k = a; k < b; k++) if (measurementKey(tokens[k]) || garmentKey(tokens[k])) return false;
  return true;
}

/** Adds range and completeness issues. Safe to call again after corrections. */
export function validateDraft(card: DraftCard): DraftCard {
  card.issues = card.issues.filter((x) => x.kind !== "missing_garment" && x.kind !== "no_measurements" && x.kind !== "out_of_range");
  if (!card.garment) card.issues.push({ kind: "missing_garment", field: "garment", message: "Which garment is this?" });
  if (!card.measurements.length) card.issues.push({ kind: "no_measurements", message: "No measurements heard yet" });
  for (const m of card.measurements) {
    const def = measureDef(m.key);
    const inches = toInches(m.value, m.unit);
    if (def && (inches < def.min || inches > def.max)) {
      card.issues.push({ kind: "out_of_range", field: m.key, message: `${def.label} ${m.value} looks unusual (expected ${def.min}–${def.max} in)` });
    }
  }
  return card;
}

export function isReady(card: DraftCard): boolean {
  return !card.issues.some((i) => i.kind === "missing_garment" || i.kind === "no_measurements");
}

export function measurementsByKey(ms: Measurement[]): Record<string, number> {
  return Object.fromEntries(ms.map((m) => [m.key, m.value]));
}
