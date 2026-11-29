import { describe, expect, it } from "vitest";
import fixtures from "./fixtures/orders.json";
import { extractOrder } from "../src/domain/extract";
import { scoreCard, type Expected } from "../src/domain/score";
import { findNumbers, tokenize } from "../src/domain/numbers";

const ref = new Date(`${fixtures.ref}T10:00:00`);

describe("numbers", () => {
  const n = (s: string) => findNumbers(tokenize(s)).map((x) => x.value);
  it("digits, decimals and fractions", () => {
    expect(n("34")).toEqual([34]);
    expect(n("34.5")).toEqual([34.5]);
    expect(n("34 arai")).toEqual([34.5]);
    expect(n("36 and half")).toEqual([36.5]);
    expect(n("arai inch")).toEqual([0.5]);
    expect(n("10 mukkal")).toEqual([10.75]);
  });
  it("Tanglish and Tamil script", () => {
    expect(n("muppathi naalu")).toEqual([34]);
    expect(n("irupathi ettu")).toEqual([28]);
    expect(n("pathinaalu")).toEqual([14]);
    expect(n("முப்பத்தி நாலு")).toEqual([34]);
  });
  it("English words", () => {
    expect(n("thirty six")).toEqual([36]);
    expect(n("forty two")).toEqual([42]);
    expect(n("eleven")).toEqual([11]);
  });
});

describe("extractOrder on sample orders", () => {
  for (const c of fixtures.cases) {
    it(`${c.id}: ${c.text}`, () => {
      const card = extractOrder(c.text, ref);
      const failed = scoreCard(card, c.expect as unknown as Expected).filter((r) => !r.ok);
      expect(failed).toEqual([]);
    });
  }
});
