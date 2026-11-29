// Vercel function: POST { text, pace } -> { audio: base64 wav }.
import { synthesize } from "../server/sarvam";

export async function POST(request: Request): Promise<Response> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return Response.json({ error: "speech_not_configured" }, { status: 503 });
  const { text, pace } = (await request.json().catch(() => ({}))) as { text?: string; pace?: number };
  if (!text?.trim()) return Response.json({ error: "empty_text" }, { status: 400 });
  try {
    return Response.json({ audio: await synthesize(text, key, pace) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "provider_error" }, { status: 502 });
  }
}
