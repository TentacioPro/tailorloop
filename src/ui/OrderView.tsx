import { useState } from "react";
import { applyPatch, parsePatch } from "../domain/corrections";
import { formatDate } from "../domain/dates";
import { GARMENTS, measureDef } from "../domain/glossary";
import { nextStage, parseStage, setStage } from "../domain/stages";
import { STAGES, type Order } from "../domain/types";
import { Icon } from "./Icon";
import { SpeakInput } from "./SpeakInput";

interface Props {
  order: Order;
  speech: boolean;
  /** Updates are functions of the latest order, so quick successive changes never overwrite each other. */
  onUpdate: (fn: (o: Order) => Order) => void;
  onBack: () => void;
}

const STAGE_LABEL: Record<string, string> = {
  measured: "Measured", cutting: "Cutting", trial: "Trial", alteration: "Alteration", ready: "Ready", delivered: "Delivered",
};

export function OrderView({ order, speech, onUpdate, onBack }: Props) {
  const [notice, setNotice] = useState("");

  function voice(text: string) {
    const p = parsePatch(text);
    if (p) {
      onUpdate((o) => applyPatch(o, p, o.stage === "measured" ? "correction" : "trial_change"));
      setNotice(`Recorded change to ${p.field}. Earlier value kept in history.`);
      return;
    }
    const s = parseStage(text);
    if (s) { onUpdate((o) => setStage(o, s, text)); setNotice(`Moved to ${STAGE_LABEL[s]}.`); return; }
    setNotice(`Didn't understand "${text}". Try "waist half inch loose" or "ready".`);
  }

  const history = (key: string) => order.changes.filter((c) => c.field === key);
  const g = GARMENTS.find((x) => x.key === order.garment)?.label ?? order.garment;
  const idx = STAGES.indexOf(order.stage);

  const measures = (
    <div className="card o-measure">
      <h3>Measurements</h3>
      <ul className="mlist">
        {order.measurements.map((m) => {
          const h = history(m.key);
          return (
            <li key={m.key}>
              <span className="mname">{measureDef(m.key)?.label ?? m.key}</span>
              <span className="mval">{m.value}{m.unit === "cm" ? " cm" : "″"}</span>
              {h.length > 0 && (
                <span className="hist">
                  {h.map((c) => <span key={c.id} title={`“${c.spoken}” on ${new Date(c.at).toLocaleString("en-IN")}`}>{String(c.old ?? "—")} → {String(c.new)}</span>)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {order.notes.length > 0 && <p className="notes"><b>Notes:</b> {order.notes.join(", ")}</p>}
    </div>
  );

  return (
    <section className="panel" aria-labelledby="order-h">
      <button type="button" className="ghost back with-icon" onClick={onBack}><Icon name="back" />All orders</button>
      <div className="split order">
        <div className="pane">
          <div className="o-head">
            <h2 id="order-h">{order.customerName} <span className="garment">{g}</span></h2>
            <p className="dates">
              <span><b>Trial:</b> {order.trialDate ? formatDate(order.trialDate) : "—"}</span>
              <span><b>Delivery:</b> {order.deliveryDate ? formatDate(order.deliveryDate) : "—"}</span>
              {order.advance !== undefined && <span><b>Advance:</b> ₹{order.advance}</span>}
            </p>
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
            <SpeakInput label="Hold to add a change" hint="“waist half inch loose”, “sleeve 1 inch short”, “delivery 14th”, “ready”" speech={speech} onText={voice} />
            {notice && <p className="notice" role="status">{notice}</p>}
          </div>
        </div>

        <div className="pane">
          {measures}
          {order.changes.length > 0 && (
            <details className="card o-history">
              <summary>History ({order.changes.length})</summary>
              <ul className="history">
                {order.changes.map((c) => (
                  <li key={c.id}>
                    <time>{new Date(c.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                    <span>{c.field}: {String(c.old ?? "—")} → {String(c.new)}</span>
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
