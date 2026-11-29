import { useState } from "react";
import { patchMeasurements, parsePatch } from "../domain/corrections";
import { formatDate } from "../domain/dates";
import { isReady, validateDraft } from "../domain/extract";
import { garmentLabel, measureDef } from "../domain/glossary";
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

/**
 * The order as a card, not a form. Values change by voice or a typed command ("sleeve 12",
 * "name Divya", "garment sherwani"); tapping a value starts that command.
 */
export function Review({ draft: initial, speech, onSave, onCancel }: Props) {
  const [card, setCard] = useState<DraftCard>(initial);
  const [corrections, setCorrections] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [prefill, setPrefill] = useState<{ text: string; n: number }>();
  const [saved, setSaved] = useState(false);

  const update = (next: DraftCard) => setCard(validateDraft({ ...next, issues: [...next.issues] }));
  const start = (text: string) => setPrefill((p) => ({ text, n: (p?.n ?? 0) + 1 }));

  function correct(text: string) {
    const p = parsePatch(text);
    if (!p) { setNotice(`Didn't understand “${text}”. Say the field and the value, like “sleeve 12” or “name Divya”.`); return; }
    if (p.op === "date") update({ ...card, [p.field]: { value: p.value, spoken: text }, issues: card.issues.filter((i) => i.field !== p.field) });
    else if (p.op === "text") update({ ...card, [p.field]: { value: p.value, spoken: text }, issues: card.issues.filter((i) => i.field !== p.field) });
    else update({ ...card, measurements: patchMeasurements(card.measurements, p).list });
    setCorrections((c) => [...c, text]);
    setNotice(`Changed ${fieldName(p.field)}.`);
  }

  async function readBack() {
    setReading(true);
    try { await playBase64Wav(await speak(draftReadback(card).tts)); }
    catch { setNotice("Read-back voice unavailable. Read the card aloud instead."); }
    finally { setReading(false); }
  }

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
  const flagged = (field: string) => card.issues.some((i) => i.field === field);

  return (
    <section className="panel" aria-labelledby="review-h">
      <div className="row between">
        <h2 id="review-h">Check the order</h2>
        <span className="pill warn">Not saved</span>
      </div>
      <div className="split review">
        <div className="col col-a">
          <p className="heard"><span>Heard</span> “{card.transcript}”</p>
          {card.issues.length > 0 && (
            <ul className="issues" aria-label="Needs checking">
              {card.issues.map((i, k) => <li key={k}>{i.message}</li>)}
            </ul>
          )}
        </div>

        <article className="order-card col col-b" aria-label="Order card">
          <div className="oc-who">
            <button type="button" className={`val ${card.customerName ? "" : "missing"}`} onClick={() => start("name ")}>
              <span className="k">Customer</span>
              <span className="v">{card.customerName?.value ?? "Say “name …”"}</span>
            </button>
            <button type="button" className={`val ${card.garment ? "" : "missing"}`} onClick={() => start("garment ")}>
              <span className="k">Garment</span>
              <span className="v">{card.garment ? garmentLabel(card.garment.value) : "Say “garment …”"}</span>
            </button>
          </div>

          <h3>Measurements <small>inches unless marked</small></h3>
          {card.measurements.length ? (
            <ul className="tiles">
              {card.measurements.map((m) => {
                const def = measureDef(m.key);
                const bad = card.issues.some((i) => i.kind === "out_of_range" && i.field === m.key);
                return (
                  <li key={m.key}>
                    <button type="button" className={`tile ${bad ? "bad" : ""}`} onClick={() => start(`${m.key} `)} aria-label={`${def?.label ?? m.key} ${m.value}${m.unit === "cm" ? " cm" : " inches"}. Change`}>
                      <span className="k">{def?.label ?? m.key} <i lang="ta">{def?.labelTa}</i></span>
                      <span className="v">{m.value}<em>{m.unit === "cm" ? "cm" : "″"}</em></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="empty">No measurements yet. Say them, like “chest 34 waist 30”.</p>}

          {card.notes.length > 0 && <p className="notes"><b>Notes</b> {card.notes.join(", ")}</p>}
          <div className="oc-dates">
            <button type="button" className={`val ${flagged("trialDate") ? "check" : ""}`} onClick={() => start("trial ")}>
              <span className="k">Trial</span><span className="v">{card.trialDate ? formatDate(card.trialDate.value) : "—"}</span>
            </button>
            <button type="button" className={`val ${flagged("deliveryDate") ? "check" : ""}`} onClick={() => start("delivery ")}>
              <span className="k">Delivery</span><span className="v">{card.deliveryDate ? formatDate(card.deliveryDate.value) : "—"}</span>
            </button>
            {card.advance && (
              <div className="val static"><span className="k">Advance</span><span className="v">₹{card.advance.value}</span></div>
            )}
          </div>
        </article>

        <div className="col col-c">
          {speech && (
            <button type="button" className="secondary with-icon readback" onClick={() => void readBack()} disabled={reading}><Icon name="speaker" />{reading ? "Reading…" : "Read back in Tamil"}</button>
          )}
          <SpeakInput
            label="Hold to correct"
            hint="Tap a value to change it, or say the field and the right value: “sleeve 11 illa 12”."
            speech={speech}
            onText={correct}
            prefill={prefill}
            placeholder="sleeve 12, name Divya, garment sherwani…"
          />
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
          {!ready && <p className="hint">To save, the card needs a garment and at least one measurement.</p>}
        </div>
      </div>
    </section>
  );
}

function fieldName(field: string): string {
  if (field === "customerName") return "the name";
  if (field === "garment") return "the garment";
  if (field === "trialDate") return "the trial date";
  if (field === "deliveryDate") return "the delivery date";
  return measureDef(field)?.label.toLowerCase() ?? field;
}
