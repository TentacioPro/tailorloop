/**
 * Local API: POST /api/stt (audio/wav body) -> { transcript }
 *            POST /api/tts ({ text, pace }) -> { audio: base64 wav }
 *            GET  /api/health -> { speech: boolean }
 * Reads SARVAM_API_KEY from the environment or from .env. No audio or text is stored or logged.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { synthesize, transcribe } from "./sarvam";

function loadEnv() {
  if (!existsSync(".env")) return;
  for (const line of readFileSync(".env", "utf-8").split(/\r?\n/)) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}
loadEnv();

const KEY = process.env.SARVAM_API_KEY ?? "";
const PORT = Number(process.env.PORT ?? 8791);
const MAX_BYTES = 8 * 1024 * 1024;

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > MAX_BYTES) throw new Error("too_large");
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks);
}

function send(res: ServerResponse, code: number, body: unknown) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/api/health") return send(res, 200, { speech: Boolean(KEY) });
    if (req.method === "POST" && req.url === "/api/stt") {
      if (!KEY) return send(res, 503, { error: "speech_not_configured" });
      const wav = await readBody(req);
      if (wav.length < 1000) return send(res, 400, { error: "audio_too_short" });
      return send(res, 200, await transcribe(wav, KEY));
    }
    if (req.method === "POST" && req.url === "/api/tts") {
      if (!KEY) return send(res, 503, { error: "speech_not_configured" });
      const { text, pace } = JSON.parse((await readBody(req)).toString("utf-8")) as { text?: string; pace?: number };
      if (!text?.trim()) return send(res, 400, { error: "empty_text" });
      return send(res, 200, { audio: await synthesize(text, KEY, pace) });
    }
    send(res, 404, { error: "not_found" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    send(res, msg === "too_large" ? 413 : 502, { error: msg.startsWith("stt") || msg.startsWith("tts") ? "provider_error" : msg });
    console.error("api error:", msg.slice(0, 120));
  }
});

server.listen(PORT, () => console.log(`TailorLoop API on http://localhost:${PORT} (speech ${KEY ? "on" : "off: typed input only"})`));
