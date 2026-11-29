/** Thin Sarvam client. The key stays on the server; the browser never sees it. */

const STT_URL = "https://api.sarvam.ai/speech-to-text";
const TTS_URL = "https://api.sarvam.ai/text-to-speech";

export interface SttResult {
  transcript: string;
  languageCode?: string;
}

export async function transcribe(wav: Buffer, key: string): Promise<SttResult> {
  const form = new FormData();
  form.append("file", new Blob([wav], { type: "audio/wav" }), "speech.wav");
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", "ta-IN");
  const res = await fetch(STT_URL, {
    method: "POST",
    headers: { "api-subscription-key": key },
    body: form,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`stt ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = (await res.json()) as { transcript?: string; language_code?: string };
  return { transcript: (body.transcript ?? "").trim(), languageCode: body.language_code };
}

export async function synthesize(text: string, key: string, pace = 0.95): Promise<string> {
  const res = await fetch(TTS_URL, {
    method: "POST",
    headers: { "api-subscription-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      inputs: [text.slice(0, 490)],
      target_language_code: "ta-IN",
      speaker: "kavitha",
      model: "bulbul:v3",
      pace,
      speech_sample_rate: 16000,
      enable_preprocessing: true,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`tts ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = (await res.json()) as { audios?: string[] };
  return body.audios?.[0] ?? ""; // base64 WAV
}
