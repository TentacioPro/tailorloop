/**
 * Editable glossary: local words for garments and measurements map to fixed keys.
 * Ranges are in inches and catch mishearings (a 340-inch chest is a mishearing, not a measurement).
 * Validate these with real tailors before relying on them.
 */

export interface MeasureDef {
  key: string;
  label: string;
  labelTa: string;
  aliases: string[];
  min: number;
  max: number;
}

export const MEASUREMENTS: MeasureDef[] = [
  { key: "chest", label: "Chest", labelTa: "மார்பு", aliases: ["chest", "bust", "maarbu", "marbu", "மார்பு"], min: 20, max: 60 },
  { key: "waist", label: "Waist", labelTa: "இடுப்பு", aliases: ["waist", "idupu", "iduppu", "இடுப்பு"], min: 18, max: 60 },
  { key: "hip", label: "Hip", labelTa: "ஹிப்", aliases: ["hip", "hips", "seat"], min: 24, max: 70 },
  { key: "shoulder", label: "Shoulder", labelTa: "தோள்", aliases: ["shoulder", "tholpattai", "thol", "தோள்"], min: 10, max: 24 },
  { key: "sleeve", label: "Sleeve", labelTa: "கை", aliases: ["sleeve", "sleeves", "kai", "கை"], min: 3, max: 30 },
  { key: "armhole", label: "Armhole", labelTa: "ஆர்ம்ஹோல்", aliases: ["armhole", "arm"], min: 10, max: 26 },
  { key: "neck", label: "Neck", labelTa: "கழுத்து", aliases: ["neck", "kazhuthu", "kaluthu", "கழுத்து"], min: 3, max: 20 },
  { key: "length", label: "Length", labelTa: "நீளம்", aliases: ["length", "neelam", "nelam", "நீளம்"], min: 8, max: 70 },
  { key: "thigh", label: "Thigh", labelTa: "தொடை", aliases: ["thigh", "thodai", "தொடை"], min: 14, max: 40 },
  { key: "bottom", label: "Bottom", labelTa: "மோரி", aliases: ["bottom", "mohri", "mori"], min: 5, max: 24 },
];

export interface GarmentDef {
  key: string;
  label: string;
  aliases: string[];
}

export const GARMENTS: GarmentDef[] = [
  { key: "blouse", label: "Blouse", aliases: ["blouse", "ravikkai", "ravikai", "ரவிக்கை", "choli"] },
  { key: "chudidar", label: "Chudidar", aliases: ["chudidar", "chudi", "churidar", "salwar", "suit"] },
  { key: "kurta", label: "Kurta", aliases: ["kurta", "kurti", "top"] },
  { key: "shirt", label: "Shirt", aliases: ["shirt", "sattai", "சட்டை"] },
  { key: "pant", label: "Pant", aliases: ["pant", "pants", "trouser", "kalsai"] },
  { key: "pavadai", label: "Pavadai", aliases: ["pavadai", "பாவாடை", "skirt", "langa"] },
  { key: "frock", label: "Frock", aliases: ["frock", "gown"] },
];

/** Words that describe fit; clauses containing them are kept as notes. */
export const FIT_WORDS = [
  "loose", "tight", "fit", "deep", "vendam", "venum", "konjam", "lining", "pad", "padded", "zip",
  "hook", "back", "front", "collar", "pocket", "puff", "princess", "cut", "piping", "lace",
];

export const UNIT_WORDS: Record<string, "in" | "cm"> = { inch: "in", inches: "in", in: "in", cm: "cm", centimetre: "cm", centimeter: "cm" };

const aliasIndex = new Map<string, string>();
for (const m of MEASUREMENTS) for (const a of m.aliases) aliasIndex.set(a, m.key);
const garmentIndex = new Map<string, string>();
for (const g of GARMENTS) for (const a of g.aliases) garmentIndex.set(a, g.key);

export function measurementKey(token: string): string | undefined {
  return aliasIndex.get(token);
}
export function garmentKey(token: string): string | undefined {
  return garmentIndex.get(token);
}

/** Words that announce a garment the list may not have: "garment sherwani", "dress nehru jacket". */
export const GARMENT_WORDS = new Set(["garment", "dress", "item", "udai", "உடை"]);

const titleCase = (s: string) => s.replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => `${a === "-" ? " " : a}${b.toUpperCase()}`);

/** Key for a garment spoken in words: known alias, or the words themselves joined by "-". */
export function garmentKeyFor(words: string[]): string {
  return garmentKey(words.join(" ")) ?? garmentKey(words[0]) ?? words.join("-");
}

/** Adds a garment the tailor used, so later orders recognise its words without "garment". */
export function learnGarment(key: string): void {
  if (!key || GARMENTS.some((g) => g.key === key)) return;
  const phrase = key.split("-").join(" ");
  GARMENTS.push({ key, label: titleCase(phrase), aliases: [phrase] });
  garmentIndex.set(phrase, key);
}

/** Learns every garment found in saved orders. The list lives in the orders themselves, on the phone. */
export function learnGarmentsFrom(orders: { garment: string }[]): void {
  for (const o of orders) learnGarment(o.garment);
}
export function measureDef(key: string): MeasureDef | undefined {
  return MEASUREMENTS.find((m) => m.key === key);
}
export function toInches(value: number, unit: "in" | "cm"): number {
  return unit === "cm" ? value / 2.54 : value;
}

export function garmentLabel(key: string): string {
  return GARMENTS.find((g) => g.key === key)?.label ?? titleCase(key.split("-").join(" "));
}
