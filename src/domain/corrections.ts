/**
 * Voice corrections and trial changes. A patch touches exactly one field.
 * "sleeve 11 illa 12"   -> set sleeve = 12
 * "sleeve 12"           -> set sleeve = 12
 * "waist half inch loose" -> waist += 0.5
 * "sleeve 1 inch short" -> sleeve -= 1
 * "trial monday"        -> trialDate = next Monday
 */
import { parseDateTokens } from "./dates";
import { DELIVERY_WORDS, TRIAL_WORDS } from "./extract";
import { measurementKey } from "./glossary";
import { findNumbers, tokenize } from "./numbers";
import type { Change, ChangeKind, Measurement, Order } from "./types";

export type Patch =
  | { field: string; op: "set"; value: number; spoken: string }
  | { field: string; op: "delta"; value: number; spoken: string }
  | { field: "trialDate" | "deliveryDate"; op: "date"; value: string; spoken: string };

const NEGATION = new Set(["illa", "illai", "alla", "not", "no", "இல்லை", "இல்ல"]);
const INCREASE = new Set(["loose", "increase", "athigam", "adhigam", "kooda", "koodu", "extra", "plus", "more", "long", "neelam", "big"]);
const DECREASE = new Set(["tight", "short", "kammi", "kami", "korai", "kurai", "kuraivu", "kuranju", "less", "minus", "reduce", "small", "cut"]);

export function parsePatch(text: string, ref: Date = new Date()): Patch | undefined {
  const tokens = tokenize(text);
  // date change
  for (let i = 0; i < tokens.length; i++) {
    if (TRIAL_WORDS.has(tokens[i]) || DELIVERY_WORDS.has(tokens[i])) {
      const d = parseDateTokens(tokens.slice(i + 1), ref);
      if (d) return { field: TRIAL_WORDS.has(tokens[i]) ? "trialDate" : "deliveryDate", op: "date", value: d.date, spoken: text };
    }
  }
  const idx = tokens.findIndex((t) => measurementKey(t));
  if (idx < 0) return undefined;
  const field = measurementKey(tokens[idx])!;
  const nums = findNumbers(tokens).filter((n) => n.start > idx || n.end <= idx);
  if (!nums.length) return undefined;
  const hasNeg = tokens.some((t) => NEGATION.has(t));
  if (hasNeg && nums.length >= 2) return { field, op: "set", value: nums[nums.length - 1].value, spoken: text };
  const up = tokens.some((t) => INCREASE.has(t));
  const down = tokens.some((t) => DECREASE.has(t));
  if (up !== down) return { field, op: "delta", value: up ? nums[0].value : -nums[0].value, spoken: text };
  return { field, op: "set", value: nums[nums.length - 1].value, spoken: text };
}

/** Apply a patch to a measurement list; returns the new list and the old value. Only `field` changes. */
export function patchMeasurements(ms: Measurement[], p: Patch): { list: Measurement[]; old: number | null; next: number } {
  if (p.op === "date") throw new Error("date patch on measurements");
  const existing = ms.find((m) => m.key === p.field);
  const old = existing ? existing.value : null;
  const next = Math.round((p.op === "set" ? p.value : (old ?? 0) + p.value) * 100) / 100;
  const list = existing
    ? ms.map((m) => (m.key === p.field ? { ...m, value: next, spoken: p.spoken } : m))
    : [...ms, { key: p.field, value: next, unit: "in" as const, spoken: p.spoken }];
  return { list, old, next };
}

let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Apply to a saved order and append a Change. Never edits other fields. */
export function applyPatch(order: Order, p: Patch, kind: ChangeKind, now: Date = new Date()): Order {
  if (p.op === "date") {
    const old = order[p.field] ?? null;
    const change: Change = { id: newId(), at: now.toISOString(), kind, field: p.field, old, new: p.value, spoken: p.spoken };
    return { ...order, [p.field]: p.value, changes: [...order.changes, change] };
  }
  const { list, old, next } = patchMeasurements(order.measurements, p);
  const change: Change = { id: newId(), at: now.toISOString(), kind, field: p.field, old, new: next, spoken: p.spoken };
  return { ...order, measurements: list, changes: [...order.changes, change] };
}

/** The value of a field as first recorded, for showing history. */
export function originalValue(order: Order, field: string): number | string | null {
  const first = order.changes.find((c) => c.field === field);
  if (first) return first.old;
  const m = order.measurements.find((x) => x.key === field);
  return m ? m.value : null;
}
