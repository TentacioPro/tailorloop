export async function speechAvailable(): Promise<boolean> {
  try {
    const r = await fetch("/api/health");
    return r.ok && ((await r.json()) as { speech: boolean }).speech;
  } catch {
    return false;
  }
}

export async function transcribe(wav: Blob): Promise<string> {
  const r = await fetch("/api/stt", { method: "POST", headers: { "Content-Type": "audio/wav" }, body: wav });
  if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? `stt ${r.status}`);
  return ((await r.json()) as { transcript: string }).transcript;
}

export async function speak(text: string, pace = 0.95): Promise<string> {
  const r = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, pace }) });
  if (!r.ok) throw new Error(`tts ${r.status}`);
  return ((await r.json()) as { audio: string }).audio;
}
