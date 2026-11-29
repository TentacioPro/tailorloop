import { useState } from "react";
import { patchMeasurements, parsePatch } from "../domain/corrections";
import { formatDate } from "../domain/dates";
import { isReady, validateDraft } from "../domain/extract";
import { GARMENTS, MEASUREMENTS, measureDef } from "../domain/glossary";
import { draftReadback } from "../domain/readback";
import type { DraftCard, Order } from "../domain/types";
import { speak } from "../api";
import { playBase64Wav } from "../audio/recorder";
import { Icon } from "./Icon";
import { SpeakInput } from "./SpeakInput";

interface Props {
  draft: DraftCard;
  speech: boolean;
  onSave: (o: Order) => void;
  onCancel: () => void;
}

export function Review({ draft: initial, speech, onSave, onCancel }: Props) {
  const [card, setCard] = useState<DraftCard>(initial);
  const [corrections, setCorrections] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const update = (next: DraftCard) => setCard(validateDraft({ ...next, issues: [...next.issues] }));

  function correct(text: string) {
    const p = parsePatch(text);
    if (!p) { setNotice(`Didn't understand "${text}". Say the field and the number, e.g. "sleeve 12".`); return; }
    if (p.op === "date") update({ ...card, [p.field]: { value: p.value, spoken: text } });
    else update({ ...card, measurements: patchMeasurements(card.measurements, p).list });
    setCorrections((c) => [...c, text]);
    setNotice(`Changed ${p.field}.`);
  }

  function setValue(key: string, raw: string) {
    const v = parseFloat(raw);
    if (Number.isNaN(v)) return;
    update({ ...card, measurements: patchMeasurements(card.measurements, { field: key, op: "set", value: v, spoken: "typed" }).list });
  }

  async function readBack() {
    setReading(true);
    try { await playBase64Wav(await speak(draftReadback(card).tts)); }
    catch { setNotice("Read-back voice unavailable; please read the card aloud."); }
    finally { setReading(false); }
  }

  const [saved, setSaved] = useState(false);

  function save() {
    if (saved) return;
    setSaved(true); // lock: nothing typed after this point can be silently dropped
    const now = new Date();
    onSave({
      id: `${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now.toISOString(),
      customerName: card.customerName?.value ?? "Customer",
      phone: card.phone?.value,
      garment: card.garment!.value,
      measurements: card.measurements,
      notes: card.notes,
      trialDate: card.trialDate?.value,
      deliveryDate: card.deliveryDate?.value,
      advance: card.advance?.value,
      stage: "measured",
      changes: [],
      transcript: [card.transcript, ...corrections].join(" | "),
    });
  }

  const ready = isReady(card);
  return (
    <section className="panel" aria-labelledby="review-h">
      <div className="row between">
        <h2 id="review-h">Check the order</h2>
        <span className="pill warn">Not saved</span>
      </div>
      <div className="split review">
      <div className="col col-a">
      <p className="heard"><span>Heard:</span> “{card.transcript}”</p>

      {card.issues.length > 0 && (
        <ul className="issues" aria-label="Needs checking">
          {card.issues.map((i, k) => <li key={k}>{i.message}</li>)}
        </ul>
      )}
      </div>

      <div className="card col col-b">
        <div className="grid2">
          <label>Customer
            <input name="customer" autoComplete="off" value={card.customerName?.value ?? ""} onChange={(e) => update({ ...card, customerName: { value: e.target.value, spoken: "typed" } })} />
          </label>
          <label>Garment
            <select value={card.garment?.value ?? ""} onChange={(e) => update({ ...card, garment: e.target.value ? { value: e.target.value, spoken: "typed" } : undefined })}>
              <option value="">Choose…</option>
              {GARMENTS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
            </select>
          </label>
        </div>

        <h3>Measurements <small>(inches unless marked)</small></h3>
        <div className="measures">
          {card.measurements.map((m) => {
            const def = measureDef(m.key);
            const bad = card.issues.some((i) => i.kind === "out_of_range" && i.field === m.key);
            return (
              <label key={m.key} className={bad ? "bad" : ""}>
                <span>{def?.label ?? m.key} <i lang="ta">{def?.labelTa}</i></span>
                <input inputMode="decimal" value={m.value} onChange={(e) => setValue(m.key, e.target.value)} aria-invalid={bad} />
                {m.unit === "cm" && <em>cm</em>}
              </label>
            );
          })}
          <label className="add">
            <span>Add</span>
            <select value="" onChange={(e) => e.target.value && setValue(e.target.value, "0")}>
              <option value="">+ measurement</option>
              {MEASUREMENTS.filter((d) => !card.measurements.some((m) => m.key === d.key)).map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
            </select>
          </label>
        </div>

        {card.notes.length > 0 && <p className="notes"><b>Notes:</b> {card.notes.join(", ")}</p>}
        <p className="dates">
          <span><b>Trial:</b> {card.trialDate ? formatDate(card.trialDate.value) : "—"}</span>
          <span><b>Delivery:</b> {card.deliveryDate ? formatDate(card.deliveryDate.value) : "—"}</span>
          {card.advance && <span><b>Advance:</b> ₹{card.advance.value}</span>}
        </p>
      </div>

      <div className="col col-c">
      {speech && (
        <div className="row gap">
          <button type="button" className="secondary with-icon" onClick={() => void readBack()} disabled={reading}><Icon name="speaker" />{reading ? "Reading…" : "Read back in Tamil"}</button>
        </div>
      )}

      <SpeakInput label="Hold to correct" hint="Say the field and the right number: “sleeve 11 illa 12”" speech={speech} onText={correct} />
      {notice && <p className="notice" role="status">{notice}</p>}

      {confirmDiscard ? (
        <div className="confirm" role="group" aria-label="Discard this order?">
          <p>Discard this order? Nothing has been saved.</p>
          <button type="button" className="ghost" onClick={onCancel}>Discard</button>
          {/* Focus lands on the safe choice so a stray Enter keeps the order. */}
          <button type="button" className="secondary" autoFocus onClick={() => setConfirmDiscard(false)}>Keep it</button>
        </div>
      ) : (
        <div className="row gap end">
          <button type="button" className="ghost" onClick={() => (card.measurements.length || corrections.length ? setConfirmDiscard(true) : onCancel())}>Discard</button>
          <button type="button" className="primary" onClick={save} disabled={!ready || saved}>{saved ? "Saving…" : "Save order"}</button>
        </div>
      )}
      {!ready && <p className="hint">To save, fill in the garment and at least one measurement.</p>}
      </div>
      </div>
    </section>
  );
}
