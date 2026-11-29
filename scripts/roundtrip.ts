/**
 * Round trip without a microphone: Bulbul speaks a sample order, Saaras transcribes it,
 * and the extractor builds the card. Shows what real STT output looks like to the parser.
 * Needs the API running (npm run server). Audio stays in memory; nothing is written to disk.
 * Usage: npx tsx scripts/roundtrip.ts
 */
import { extractOrder } from "../src/domain/extract";

const API = process.env.TL_API ?? "http://localhost:8791";
const SAMPLES = [
  "Priya, blouse, chest 34, waist 30, sleeve 11, konjam loose, trial Friday, delivery 12th.",
  "ப்ரியா, ப்ளவுஸ், செஸ்ட் முப்பத்தி நாலு, வெயிஸ்ட் முப்பது, ஸ்லீவ் பதினொன்று, டிரையல் வெள்ளிக்கிழமை.",
  "Lakshmi ravikkai, chest muppathi naalu, waist irupathi ettu, shoulder pathinaalu, delivery naalaikku.",
];

async function main() {
  const ref = new Date();
  for (const text of SAMPLES) {
    const tts = await fetch(`${API}/api/tts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, pace: 1.0 }) });
    if (!tts.ok) { console.log(`TTS failed ${tts.status}`); continue; }
    const { audio } = (await tts.json()) as { audio: string };
    const wav = Buffer.from(audio, "base64");
    const stt = await fetch(`${API}/api/stt`, { method: "POST", headers: { "Content-Type": "audio/wav" }, body: wav });
    if (!stt.ok) { console.log(`STT failed ${stt.status}: ${await stt.text()}`); continue; }
    const { transcript } = (await stt.json()) as { transcript: string };
    const card = extractOrder(transcript, ref);
    console.log("\nsaid:     ", text);
    console.log("heard:    ", transcript);
    console.log("card:     ", JSON.stringify({
      name: card.customerName?.value, garment: card.garment?.value,
      m: Object.fromEntries(card.measurements.map((m) => [m.key, m.value])),
      trial: card.trialDate?.value, delivery: card.deliveryDate?.value, notes: card.notes,
    }));
    console.log("issues:   ", card.issues.map((i) => i.kind).join(", ") || "none");
  }
}
void main();
