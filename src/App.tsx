import { useEffect, useMemo, useRef, useState } from "react";
import { speak, speechAvailable } from "./api";
import { playBase64Wav } from "./audio/recorder";
import { formatDate } from "./domain/dates";
import { extractOrder } from "./domain/extract";
import { briefText, orderSummary } from "./domain/readback";
import { dayBrief } from "./domain/stages";
import type { DraftCard, Order } from "./domain/types";
import { garmentLabel } from "./domain/glossary";
import { allOrders, exportJson, saveOrder } from "./store/db";
import { OrderView } from "./ui/OrderView";
import { Review } from "./ui/Review";
import { Icon } from "./ui/Icon";
import { SpeakInput } from "./ui/SpeakInput";

type View = { kind: "home" } | { kind: "review"; draft: DraftCard } | { kind: "order"; id: string };

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [view, setView] = useState<View>({ kind: "home" });
  const [speech, setSpeech] = useState(false);
  const [query, setQuery] = useState("");
  const [saveError, setSaveError] = useState("");
  // Source of truth for updates: every change applies to the latest order, never a stale copy.
  const latest = useRef<Order[]>([]);

  useEffect(() => {
    void allOrders().then((list) => { latest.current = list; setOrders(list); });
    void speechAvailable().then(setSpeech);
  }, []);

  function commit(next: Order) {
    const exists = latest.current.some((o) => o.id === next.id);
    latest.current = exists ? latest.current.map((o) => (o.id === next.id ? next : o)) : [next, ...latest.current];
    setOrders(latest.current);
    saveOrder(next).then(() => setSaveError(""), () => setSaveError("Couldn't save on this phone. Use Backup before closing."));
  }

  function updateOrder(id: string, fn: (o: Order) => Order) {
    const cur = latest.current.find((o) => o.id === id);
    if (cur) commit(fn(cur));
  }

  const brief = useMemo(() => dayBrief(orders), [orders]);
  const visible = orders.filter((o) => !query || orderSummary(o).toLowerCase().includes(query.toLowerCase()));

  async function readBrief() {
    try { await playBase64Wav(await speak(briefText(brief))); } catch { /* text is on screen */ }
  }

  async function download() {
    const blob = new Blob([await exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tailorloop-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="app">
      <header className="top">
        <h1><span className="mark"><Icon name="scissors" /></span>TailorLoop</h1>
        <span className={`pill ${speech ? "ok" : ""}`}>{speech ? "Voice on" : "Typing mode"}</span>
      </header>

      <main>
        {saveError && <p className="error" role="alert">{saveError}</p>}
        {view.kind === "home" && (
          <div className="split home">
           <div className="col col-a">
            <section className="panel" aria-labelledby="today-h">
              <div className="row between">
                <h2 id="today-h">Today</h2>
                {speech && <button type="button" className="ghost with-icon" onClick={() => void readBrief()}><Icon name="speaker" />Inniki enna?</button>}
              </div>
              <div className="today">
                <div><b>{brief.trials.length}</b><span>Trials</span></div>
                <div><b>{brief.deliveries.length}</b><span>Deliveries</span></div>
                <div className={brief.overdue.length ? "late" : ""}><b>{brief.overdue.length}</b><span>Overdue</span></div>
              </div>
            </section>

            <section className="panel" aria-labelledby="new-h">
              <h2 id="new-h">New order</h2>
              <SpeakInput
                big
                label="Hold to speak the order"
                hint="Name, garment, measurements, trial and delivery: “Priya blouse chest 34 waist 30 sleeve 11 trial Friday delivery 12th”"
                speech={speech}
                onText={(t) => setView({ kind: "review", draft: extractOrder(t) })}
              />
            </section>
           </div>

            <section className="panel col col-b" aria-labelledby="orders-h">
              <div className="row between">
                <h2 id="orders-h">Orders <small>({orders.length})</small></h2>
                <button type="button" className="ghost" onClick={() => void download()} disabled={!orders.length}>Backup</button>
              </div>
              <label className="sr-only" htmlFor="q">Search orders</label>
              <input id="q" className="search" type="search" autoComplete="off" placeholder="Search by customer or garment…" value={query} onChange={(e) => setQuery(e.target.value)} />
              {visible.length === 0 ? (
                <p className="empty">{orders.length ? "No match." : "No orders yet. Say or type the first one above."}</p>
              ) : (
                <ul className="orders">
                  {visible.map((o) => (
                    <li key={o.id}>
                      <button type="button" onClick={() => setView({ kind: "order", id: o.id })}>
                        <span className="who">{o.customerName} <span>{garmentLabel(o.garment)}</span></span>
                        <span className={`stage s-${o.stage}`}>{o.stage}</span>
                        <span className="when">{o.deliveryDate ? `Due ${formatDate(o.deliveryDate)}` : ""}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {view.kind === "review" && (
          <Review
            draft={view.draft}
            speech={speech}
            onCancel={() => setView({ kind: "home" })}
            onSave={(o) => { commit(o); setView({ kind: "order", id: o.id }); }}
          />
        )}

        {view.kind === "order" && (() => {
          const o = orders.find((x) => x.id === view.id);
          return o ? (
            <OrderView order={o} speech={speech} onUpdate={(fn) => updateOrder(o.id, fn)} onBack={() => setView({ kind: "home" })} />
          ) : <p className="empty">Order not found.</p>;
        })()}
      </main>
      <footer className="foot">Orders stay on this phone. No audio is kept.</footer>
    </div>
  );
}
