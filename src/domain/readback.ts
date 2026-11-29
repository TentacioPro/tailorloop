/**
 * Read-back text. `display` is what the screen shows; `tts` is what the voice reads,
 * with Tamil labels and fractions spoken as arai/kaal/mukkal.
 */
import { formatDate } from "./dates";
import { GARMENTS, measureDef } from "./glossary";
import { spokenNumber } from "./numbers";
import type { DayBrief } from "./stages";
import type { DraftCard, Order } from "./types";

export function draftReadback(card: DraftCard): { display: string[]; tts: string } {
  const display: string[] = [];
  const tts: string[] = [];
  if (card.customerName) {
    display.push(card.customerName.value);
    tts.push(card.customerName.value);
  }
  if (card.garment) {
    const g = GARMENTS.find((x) => x.key === card.garment!.value);
    display.push(g?.label ?? card.garment.value);
    tts.push(g?.label ?? card.garment.value);
  }
  for (const m of card.measurements) {
    const def = measureDef(m.key);
    const unit = m.unit === "cm" ? " cm" : "";
    display.push(`${def?.label ?? m.key} ${m.value}${unit}`);
    tts.push(`${def?.labelTa ?? m.key} ${spokenNumber(m.value)}${unit}`);
  }
  if (card.trialDate) {
    display.push(`Trial ${formatDate(card.trialDate.value)}`);
    tts.push(`டிரையல் ${formatDate(card.trialDate.value)}`);
  }
  if (card.deliveryDate) {
    display.push(`Delivery ${formatDate(card.deliveryDate.value)}`);
    tts.push(`டெலிவரி ${formatDate(card.deliveryDate.value)}`);
  }
  tts.push("சரியா?");
  return { display, tts: tts.join(". ") };
}

export function briefText(b: DayBrief): string {
  const parts: string[] = [];
  parts.push(b.trials.length ? `இன்னிக்கு ${b.trials.length} டிரையல்: ${b.trials.map((o) => o.customerName).join(", ")}` : "இன்னிக்கு டிரையல் இல்லை");
  parts.push(b.deliveries.length ? `${b.deliveries.length} டெலிவரி: ${b.deliveries.map((o) => o.customerName).join(", ")}` : "டெலிவரி இல்லை");
  if (b.overdue.length) parts.push(`${b.overdue.length} ஆர்டர் தாமதம்: ${b.overdue.map((o) => o.customerName).join(", ")}`);
  return parts.join(". ");
}

export function orderSummary(o: Order): string {
  const g = GARMENTS.find((x) => x.key === o.garment)?.label ?? o.garment;
  return `${o.customerName} · ${g}`;
}
