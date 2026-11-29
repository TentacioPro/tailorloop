import { describe, expect, it } from "vitest";
import fixtures from "./fixtures/corrections.json";
import { applyPatch, parsePatch } from "../src/domain/corrections";
import { extractOrder } from "../src/domain/extract";
import { dayBrief, parseStage, setStage } from "../src/domain/stages";
import type { Order } from "../src/domain/types";

const ref = new Date(`${fixtures.ref}T10:00:00`);

function sampleOrder(): Order {
  const card = extractOrder("Priya blouse chest 34 waist 30 sleeve 11 hip 38 length 14 trial friday delivery 12th", ref);
  return {
    id: "t1", createdAt: ref.toISOString(), customerName: card.customerName!.value, garment: card.garment!.value,
    measurements: card.measurements, notes: card.notes, trialDate: card.trialDate?.value,
    deliveryDate: card.deliveryDate?.value, stage: "measured", changes: [], transcript: card.transcript,
  };
}

describe("parsePatch", () => {
  for (const c of fixtures.cases) {
    it(c.text, () => {
      const p = parsePatch(c.text, ref);
      expect(p && { field: p.field, op: p.op, value: p.value }).toEqual(c.expect);
    });
  }
});

describe("a correction changes exactly one field", () => {
  it("keeps every other measurement and appends history", () => {
    const before = sampleOrder();
    const after = applyPatch(before, parsePatch("waist half inch loose", ref)!, "trial_change", ref);
    const changed = after.measurements.filter((m) => before.measurements.find((b) => b.key === m.key)!.value !== m.value);
    expect(changed.map((m) => [m.key, m.value])).toEqual([["waist", 30.5]]);
    expect(after.changes).toHaveLength(1);
    expect(after.changes[0]).toMatchObject({ field: "waist", old: 30, new: 30.5, kind: "trial_change" });
    expect(after.trialDate).toBe(before.trialDate);
    expect(after.customerName).toBe(before.customerName);
  });
  it("a second change keeps the first in history", () => {
    let o = sampleOrder();
    o = applyPatch(o, parsePatch("sleeve 11 illa 12", ref)!, "correction", ref);
    o = applyPatch(o, parsePatch("sleeve 1 inch short", ref)!, "trial_change", ref);
    expect(o.measurements.find((m) => m.key === "sleeve")!.value).toBe(11);
    expect(o.changes.map((c) => [c.old, c.new])).toEqual([[11, 12], [12, 11]]);
  });
});

describe("stages and day brief", () => {
  it("parses stage words and records the change", () => {
    expect(parseStage("Priya blouse ready")).toBe("ready");
    expect(parseStage("kuduthachu")).toBe("delivered");
    const o = setStage(sampleOrder(), "cutting", "cutting", ref);
    expect(o.changes[0]).toMatchObject({ field: "stage", old: "measured", new: "cutting" });
  });
  it("lists today's trials and overdue deliveries", () => {
    const a = { ...sampleOrder(), id: "a", trialDate: "2026-11-29" };
    const b = { ...sampleOrder(), id: "b", deliveryDate: "2026-11-20" };
    const c = { ...sampleOrder(), id: "c", deliveryDate: "2026-11-20", stage: "delivered" as const };
    const brief = dayBrief([a, b, c], ref);
    expect(brief.trials.map((o) => o.id)).toEqual(["a"]);
    expect(brief.overdue.map((o) => o.id)).toEqual(["b"]);
  });
});
