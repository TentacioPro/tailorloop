/** Compare a DraftCard with an expected card; used by tests and the eval script. */
import type { DraftCard } from "./types";

export interface Expected {
  name?: string;
  garment?: string;
  m: Record<string, number>;
  units?: Record<string, "in" | "cm">;
  trial?: string;
  delivery?: string;
  advance?: number;
  phone?: string;
  notes?: string[];
  issues?: string[];
}

export interface FieldResult {
  field: string;
  ok: boolean;
  got: unknown;
  want: unknown;
}

export function scoreCard(card: DraftCard, e: Expected): FieldResult[] {
  const r: FieldResult[] = [];
  const push = (field: string, got: unknown, want: unknown) => r.push({ field, got, want, ok: got === want });
  if (e.name !== undefined) push("name", card.customerName?.value, e.name);
  if (e.garment !== undefined) push("garment", card.garment?.value, e.garment);
  for (const [k, v] of Object.entries(e.m)) push(`m.${k}`, card.measurements.find((x) => x.key === k)?.value, v);
  for (const [k, u] of Object.entries(e.units ?? {})) push(`unit.${k}`, card.measurements.find((x) => x.key === k)?.unit, u);
  push("trial", card.trialDate?.value, e.trial);
  push("delivery", card.deliveryDate?.value, e.delivery);
  push("advance", card.advance?.value, e.advance);
  push("phone", card.phone?.value, e.phone);
  for (const n of e.notes ?? []) r.push({ field: `note:${n}`, got: card.notes, want: n, ok: card.notes.some((x) => x.includes(n)) });
  for (const i of e.issues ?? []) r.push({ field: `issue:${i}`, got: card.issues.map((x) => x.kind), want: i, ok: card.issues.some((x) => x.kind === i) });
  // a correct date must not be flagged for checking
  if (!(e.issues ?? []).includes("date_check")) {
    const flagged = card.issues.some((x) => x.kind === "date_check");
    r.push({ field: "no_false_date_check", got: flagged, want: false, ok: !flagged });
  }
  // no invented measurements: every extracted key must be expected (or flagged as a duplicate)
  const extra = card.measurements.filter((x) => !(x.key in e.m) && !(e.issues ?? []).includes("duplicate_measurement"));
  r.push({ field: "no_invented_measurements", got: extra.map((x) => x.key), want: [], ok: extra.length === 0 });
  return r;
}
