import { useState } from "react";
import { applyPatch, parsePatch } from "../domain/corrections";
import { formatDate } from "../domain/dates";
import { garmentLabel, learnGarment, measureDef } from "../domain/glossary";
import { nextStage, parseStage, setStage } from "../domain/stages";
import { STAGES, type Change, type Order } from "../domain/types";
import { Icon } from "./Icon";
import { SpeakInput } from "./SpeakInput";

interface Props {
  order: Order;
  speech: boolean;
  /** Updates are functions of the latest order, so quick successive changes never overwrite each other. */
  onUpdate: (fn: (o: Order) => Order) => void;
  /** Phone and tablet show a back button; the desktop detail pane does not need one. */
  onBack?: () => void;
}

export const STAGE_LABEL: Record<string, string> = {
  measured: "Measured", cutting: "Cutting", trial: "Trial", alteration: "Alteration", ready: "Ready", delivered: "Delivered",
};

function fieldLabel(field: string): string {
  if (field === "customerName") return "Name";
  if (field === "garment") return "Garment";
  if (field === "trialDate") return "Trial";
  if (field === "deliveryDate") return "Delivery";
  if (field === "stage") return "Stage";
  return measureDef(field)?.label ?? field;
}

function changeValue(c: Change, v: Change["old"]): string {
  if (v === null || v === undefined) return "—";
  if (c.field === "garment") return garmentLabel(String(v));
  if (c.field === "stage") return STAGE_LABEL[String(v)] ?? String(v);
  if (c.field === "trialDate" || c.field === "deliveryDate") return formatDate(String(v));
  return String(v);
}

export function OrderView({ order, speech, onUpdate, onBack }: Props) {
  const [notice, setNotice] = useState("");
  const [prefill, setPrefill] = useState<{ text: string; n: number }>();
  const start = (text: string) => setPrefill((p) => ({ text, n: (p?.n ?? 0) + 1 }));

  function voice(text: string) {
    const p = parsePatch(text);
    if (p) {
      if (p.field === "garment") learnGarment(p.value as string);
      onUpdate((o) => applyPatch(o, p, o.stage === "measured" ? "correction" : "trial_change"));
      setNotice(`Changed ${fieldLabel(p.field).toLowerCase()}. The earlier value is kept in history.`);
      return;
    }
    const s = parseStage(text);
    if (s) { onUpdate((o) => setStage(o, s, text)); setNotice(`Moved to ${STAGE_LABEL[s]}.`); return; }
    setNotice(`Didn't understand “${text}”. Try “waist half inch loose” or “ready”.`);
  }

  const history = (key: string) => order.changes.filter((c) => c.field === key);
  const idx = STAGES.indexOf(order.stage);

  const measures = (
    <div className="card o-measure">
      <h3>Measurements <small>tap one to change it</small></h3>
      <ul className="mlist">
        {order.measurements.map((m) => {
          const h = history(m.key);
          return (
            <li key={m.key}>
              <button type="button" className="mrow" onClick={() => start(`${m.key} `)} aria-label={`${measureDef(m.key)?.label ?? m.key} ${m.value}. Change`}>
                <span className="mname">{measureDef(m.key)?.label ?? m.key}</span>
                <span className="mval">{m.value}{m.unit === "cm" ? " cm" : "″"}</span>
                {h.length > 0 && (
                  <span className="hist">
                    {h.map((c) => <span key={c.id} title={`“${c.spoken}” on ${new Date(c.at).toLocaleString("en-IN")}`}>{String(c.old ?? "—")} → {String(c.new)}</span>)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {order.notes.length > 0 && <p className="notes"><b>Notes</b> {order.notes.join(", ")}</p>}
    </div>
  );

  return (
    <section className="panel order-panel" aria-labelledby="order-h">
      {onBack && <button type="button" className="ghost back with-icon" onClick={onBack}><Icon name="back" />All orders</button>}
      <div className="split order">
        <div className="pane">
          <div className="o-head">
            <h2 id="order-h">{order.customerName} <span className="garment">{garmentLabel(order.garment)}</span></h2>
            <dl className="facts">
              <div><dt>Trial</dt><dd>{order.trialDate ? formatDate(order.trialDate) : "—"}</dd></div>
              <div><dt>Delivery</dt><dd>{order.deliveryDate ? formatDate(order.deliveryDate) : "—"}</dd></div>
              {order.advance !== undefined && <div><dt>Advance</dt><dd>₹{order.advance}</dd></div>}
              {order.phone && <div><dt>Phone</dt><dd><a href={`tel:${order.phone}`}>{order.phone}</a></dd></div>}
            </dl>
            <ol className="stages" aria-label="Order stage">
              {STAGES.map((s, i) => (
                <li key={s} className={i < idx ? "done" : i === idx ? "now" : ""} aria-current={i === idx ? "step" : undefined}>{STAGE_LABEL[s]}</li>
              ))}
            </ol>
            {order.stage !== "delivered" && (
              <button type="button" className="secondary" onClick={() => onUpdate((o) => setStage(o, nextStage(o.stage), "tap"))}>
                Mark {STAGE_LABEL[nextStage(order.stage)]}
              </button>
            )}
          </div>
          <div className="o-voice">
            <SpeakInput
              label="Hold to add a change"
              hint="“waist half inch loose”, “sleeve 1 inch short”, “delivery 14th”, “ready”"
              speech={speech}
              onText={voice}
              prefill={prefill}
              placeholder="waist half inch loose, ready…"
            />
            {notice && <p className="notice" role="status">{notice}</p>}
          </div>
        </div>

        <div className="pane">
          {measures}
          {order.changes.length > 0 && (
            <details className="card o-history">
              <summary>History ({order.changes.length})</summary>
              <ul className="history">
                {[...order.changes].reverse().map((c) => (
                  <li key={c.id}>
                    <time>{new Date(c.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                    <span>{fieldLabel(c.field)}: {changeValue(c, c.old)} → {changeValue(c, c.new)}</span>
                    <q>{c.spoken}</q>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
