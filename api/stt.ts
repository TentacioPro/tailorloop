// Vercel function: POST audio/wav -> { transcript }. The key never reaches the browser; nothing is stored.
import { transcribe } from "../server/sarvam";

const MAX_BYTES = 4 * 1024 * 1024; // under Vercel's request limit; ~2 min of 16 kHz audio

export async function POST(request: Request): Promise<Response> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return Response.json({ error: "speech_not_configured" }, { status: 503 });
  const wav = Buffer.from(await request.arrayBuffer());
  if (wav.length < 1000) return Response.json({ error: "audio_too_short" }, { status: 400 });
  if (wav.length > MAX_BYTES) return Response.json({ error: "too_large" }, { status: 413 });
  try {
    return Response.json(await transcribe(wav, key), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "provider_error" }, { status: 502 });
  }
}
