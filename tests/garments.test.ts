import { describe, expect, it } from "vitest";
import { applyPatch, parsePatch } from "../src/domain/corrections";
import { extractOrder } from "../src/domain/extract";
import { garmentKey, garmentLabel, learnGarment, learnGarmentsFrom } from "../src/domain/glossary";
import type { Order } from "../src/domain/types";

const ref = new Date("2026-11-29T10:00:00");

describe("garments not in the list", () => {
  it("keeps the spoken word after 'garment' as a new garment, never a guess", () => {
    const card = extractOrder("Ravi garment sherwani chest 40 waist 36 delivery 10th", ref);
    expect(card.garment).toEqual({ value: "sherwani", spoken: "garment sherwani" });
    expect(card.customerName?.value).toBe("Ravi");
    expect(card.issues.some((i) => i.kind === "missing_garment")).toBe(false);
  });

  it("takes up to two words, stopping at a measurement or number", () => {
    const card = extractOrder("Arun dress nehru jacket chest 40", ref);
    expect(card.garment?.value).toBe("nehru-jacket");
    expect(garmentLabel("nehru-jacket")).toBe("Nehru Jacket");
    expect(card.measurements.map((m) => m.key)).toEqual(["chest"]);
  });

  it("an unknown word without 'garment' still asks, it does not guess", () => {
    const card = extractOrder("Meena lehenga waist 28 length 40", ref);
    expect(card.garment).toBeUndefined();
    expect(card.issues.some((i) => i.kind === "missing_garment")).toBe(true);
  });

  it("asks when an unknown second word may be the garment, not the name", () => {
    const card = extractOrder("Kaveri anarkali waist 30 length 52", ref);
    expect(card.garment).toBeUndefined();
    expect(card.issues.map((i) => i.message)).toContain("Is “anarkali” the garment? Say “garment anarkali”, then “name Kaveri”.");
  });

  it("a known word after 'garment' maps to the known garment", () => {
    expect(extractOrder("Kavi garment ravikkai chest 34", ref).garment?.value).toBe("blouse");
  });

  it("learns a garment once an order with it is saved, then hears it unprompted", () => {
    expect(garmentKey("lehenga")).toBeUndefined();
    learnGarmentsFrom([{ garment: "lehenga" }, { garment: "blouse" }]);
    expect(extractOrder("Meena lehenga waist 28", ref).garment?.value).toBe("lehenga");
    learnGarment("nehru-jacket");
    expect(extractOrder("Arun nehru jacket chest 40", ref).garment?.value).toBe("nehru-jacket");
  });
});

describe("name and garment corrections by voice", () => {
  it("parses 'name ...' and 'garment ...' as one-field text patches", () => {
    expect(parsePatch("name Divya Rani", ref)).toMatchObject({ field: "customerName", op: "text", value: "Divya Rani" });
    expect(parsePatch("garment kurta", ref)).toMatchObject({ field: "garment", op: "text", value: "kurta" });
    expect(parsePatch("garment pathani suit", ref)).toMatchObject({ field: "garment", op: "text", value: "pathani-suit" });
    expect(parsePatch("kurta", ref)).toMatchObject({ field: "garment", op: "text", value: "kurta" });
  });

  it("applies to a saved order with history, touching only that field", () => {
    const o: Order = {
      id: "g1", createdAt: ref.toISOString(), customerName: "Divya", garment: "chudidar",
      measurements: [{ key: "chest", value: 38, unit: "in", spoken: "chest 38" }], notes: [], stage: "measured", changes: [], transcript: "",
    };
    const next = applyPatch(o, parsePatch("garment anarkali", ref)!, "correction", ref);
    expect(next.garment).toBe("anarkali");
    expect(next.measurements).toEqual(o.measurements);
    expect(next.changes).toHaveLength(1);
    expect(next.changes[0]).toMatchObject({ field: "garment", old: "chudidar", new: "anarkali" });
  });
});
