import { useEffect, useId, useRef, useState } from "react";
import { Recorder } from "../audio/recorder";
import { transcribe } from "../api";
import { Icon } from "./Icon";

interface Props {
  label: string;
  hint: string;
  speech: boolean;
  onText: (text: string) => void;
  big?: boolean;
  /** Starts a typed command, e.g. "sleeve " after the tailor taps the sleeve value. `n` changes on every tap. */
  prefill?: { text: string; n: number };
  placeholder?: string;
}

/** Hold to speak (or tap to start/stop with keyboard), with a typed fallback that is always there. */
export function SpeakInput({ label, hint, speech, onText, big, prefill, placeholder }: Props) {
  const rec = useRef<Recorder>();
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [error, setError] = useState("");
  const [typed, setTyped] = useState("");
  const inputId = useId();
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!prefill) return;
    setTyped(prefill.text);
    box.current?.focus();
  }, [prefill]);

  async function begin() {
    if (state !== "idle") return;
    setError("");
    try {
      rec.current = new Recorder();
      await rec.current.start();
      setState("recording");
    } catch {
      setError("Microphone not available. Type below instead.");
      setState("idle");
    }
  }

  async function end() {
    if (state !== "recording" || !rec.current) return;
    setState("working");
    try {
      const out = await rec.current.stop();
      if (!out) { setError("Too short. Hold the button while you speak."); return; }
      const text = await transcribe(out.wav);
      if (!text) { setError("Didn't catch that. Try again or type it."); return; }
      onText(text);
    } catch {
      setError("Couldn't reach speech service. Type below instead.");
    } finally {
      setState("idle");
    }
  }

  const btnLabel = state === "recording" ? "Listening… release to finish" : state === "working" ? "Writing it down…" : label;

  return (
    <div className="speak">
      {speech && (
        <button
          type="button"
          className={`speak-btn ${big ? "big" : ""} ${state}`}
          aria-pressed={state === "recording"}
          disabled={state === "working"}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); void begin(); }}
          onPointerUp={() => void end()}
          onPointerCancel={() => void end()}
          onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); void (state === "recording" ? end() : begin()); } }}
        >
          {state === "recording" ? <span className="dot" aria-hidden="true" /> : <Icon name="mic" />}
          {btnLabel}
        </button>
      )}
      <p className="hint">{speech ? hint : "Speech is off on this server. Type the same words instead."}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <form
        className="typed"
        onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { onText(typed.trim()); setTyped(""); } }}
      >
        <label className="sr-only" htmlFor={inputId}>Type instead</label>
        <input ref={box} id={inputId} name="order-text" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" placeholder={placeholder ?? "Or type it…"} enterKeyHint="done" />
        <button type="submit" className="ghost">Add</button>
      </form>
    </div>
  );
}
