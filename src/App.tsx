import { useEffect, useMemo, useRef, useState } from "react";
import { speak, speechAvailable } from "./api";
import { playBase64Wav } from "./audio/recorder";
import { formatDate } from "./domain/dates";
import { extractOrder } from "./domain/extract";
import { garmentLabel, learnGarment, learnGarmentsFrom } from "./domain/glossary";
import { briefText, orderSummary } from "./domain/readback";
import { dayBrief } from "./domain/stages";
import type { DraftCard, Order } from "./domain/types";
import { allOrders, exportJson, saveOrder } from "./store/db";
import { Icon } from "./ui/Icon";
import { OrderView, STAGE_LABEL } from "./ui/OrderView";
import { Review } from "./ui/Review";
import { SpeakInput } from "./ui/SpeakInput";

type View = { kind: "home" } | { kind: "review"; draft: DraftCard } | { kind: "order"; id: string };
type Filter = "all" | "trials" | "due" | "overdue" | "ready";
/** Phone is where orders are spoken; tablet and desktop are mostly for looking them up. */
type Mode = "phone" | "tablet" | "desk";

function useMode(): Mode {
  const get = (): Mode => (window.innerWidth >= 1024 ? "desk" : window.innerWidth >= 768 ? "tablet" : "phone");
  const [mode, setMode] = useState<Mode>(get);
  useEffect(() => {
    const onResize = () => setMode(get());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return mode;
}

/** Open orders by delivery date, undated after dated, delivered last. */
function byDue(a: Order, b: Order): number {
  const done = Number(a.stage === "delivered") - Number(b.stage === "delivered");
  if (done) return done;
  if (a.deliveryDate && b.deliveryDate) return a.deliveryDate.localeCompare(b.deliveryDate);
  if (a.deliveryDate || b.deliveryDate) return a.deliveryDate ? -1 : 1;
  return b.createdAt.localeCompare(a.createdAt);
}

const NEW_ORDER_HINT = "Name, garment, measurements, trial and delivery: “Priya blouse chest 34 waist 30 sleeve 11 trial Friday delivery 12th”. For a garment not on the list, say “garment sherwani”.";

const FILTERS: [Filter, string][] = [["all", "All"], ["trials", "Trials today"], ["due", "Due today"], ["overdue", "Overdue"], ["ready", "Ready"]];

export default function App() {
  const mode = useMode();
  const [orders, setOrders] = useState<Order[]>([]);
  const [view, setView] = useState<View>({ kind: "home" });
  const [speech, setSpeech] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [saveError, setSaveError] = useState("");
  // Source of truth for updates: every change applies to the latest order, never a stale copy.
  const latest = useRef<Order[]>([]);

  useEffect(() => {
    void allOrders().then((list) => { learnGarmentsFrom(list); latest.current = list; setOrders(list); });
    void speechAvailable().then(setSpeech);
  }, []);

  function commit(next: Order) {
    learnGarment(next.garment);
    const exists = latest.current.some((o) => o.id === next.id);
    latest.current = exists ? latest.current.map((o) => (o.id === next.id ? next : o)) : [next, ...latest.current];
    setOrders(latest.current);
    saveOrder(next).then(() => setSaveError(""), () => setSaveError("Couldn't save on this device. Use Backup before closing."));
  }

  function updateOrder(id: string, fn: (o: Order) => Order) {
    const cur = latest.current.find((o) => o.id === id);
    if (cur) commit(fn(cur));
  }

  const brief = useMemo(() => dayBrief(orders), [orders]);
  const counts: Record<Filter, number> = {
    all: orders.length,
    trials: brief.trials.length,
    due: brief.deliveries.length,
    overdue: brief.overdue.length,
    ready: orders.filter((o) => o.stage === "ready").length,
  };
  const inFilter = (o: Order) =>
    filter === "all" ? true :
    filter === "trials" ? brief.trials.includes(o) :
    filter === "due" ? brief.deliveries.includes(o) :
    filter === "overdue" ? brief.overdue.includes(o) : o.stage === "ready";
  const q = query.trim().toLowerCase();
  const visible = orders
    .filter((o) => inFilter(o) && (!q || `${orderSummary(o)} ${garmentLabel(o.garment)}`.toLowerCase().includes(q)))
    .sort(byDue);

  async function readBrief() {
    try { await playBase64Wav(await speak(briefText(brief))); } catch { /* the counts are on screen */ }
  }

  async function download() {
    const blob = new Blob([await exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tailorloop-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const home = () => setView({ kind: "home" });
  const startReview = (t: string) => setView({ kind: "review", draft: extractOrder(t) });
  const selectedId = view.kind === "order" ? view.id : undefined;
  const selected = selectedId ? orders.find((o) => o.id === selectedId) : undefined;

  const capture = (big: boolean) => (
    <section className={`panel capture ${big ? "" : "compact"}`} aria-labelledby="new-h">
      <h2 id="new-h">New order</h2>
      <SpeakInput
        big={big}
        label={big ? "Hold to speak the order" : "Hold to speak a new order"}
        hint={NEW_ORDER_HINT}
        speech={speech}
        onText={startReview}
        placeholder="Or type: Priya blouse chest 34 waist 30 trial Friday…"
      />
    </section>
  );

  const list = (
    <section className="panel list-panel" aria-labelledby="orders-h">
      <div className="row between">
        <h2 id="orders-h">Orders</h2>
        <div className="row tools">
          {speech && <button type="button" className="ghost with-icon" onClick={() => void readBrief()}><Icon name="speaker" />Inniki enna?</button>}
          <button type="button" className="ghost" onClick={() => void download()} disabled={!orders.length}>Backup</button>
        </div>
      </div>
      <div className="chips" role="group" aria-label="Show">
        {FILTERS.map(([f, label]) => (
          <button key={f} type="button" className={`chip ${f === "overdue" && counts.overdue ? "late" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {label} <b>{counts[f]}</b>
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor="q">Search orders</label>
      <input id="q" className="search" type="search" autoComplete="off" placeholder="Search by customer or garment…" value={query} onChange={(e) => setQuery(e.target.value)} />
      {visible.length === 0 ? (
        <p className="empty">{orders.length ? "No orders match." : "No orders yet. Say or type the first one."}</p>
      ) : (
        <ul className="orders">
          {mode !== "phone" && (
            <li className="orders-head" aria-hidden="true"><span>Customer</span><span>Stage</span><span>Trial</span><span>Delivery</span></li>
          )}
          {visible.map((o) => (
            <li key={o.id}>
              <button type="button" className="orow" aria-current={o.id === selectedId ? "true" : undefined} onClick={() => setView({ kind: "order", id: o.id })}>
                <span className="who">{o.customerName} <span>{garmentLabel(o.garment)}</span></span>
                <span className={`stage s-${o.stage}`}>{STAGE_LABEL[o.stage]}</span>
                <span className="c-trial">{o.trialDate ? formatDate(o.trialDate) : "—"}</span>
                <span className={`when ${brief.overdue.includes(o) ? "late" : ""}`}>{o.deliveryDate ? (mode === "phone" ? `Due ${formatDate(o.deliveryDate)}` : formatDate(o.deliveryDate)) : "—"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const review = view.kind === "review" && (
    <Review
      key={view.draft.transcript}
      draft={view.draft}
      speech={speech}
      onCancel={home}
      onSave={(o) => { commit(o); setView({ kind: "order", id: o.id }); }}
    />
  );
  const detail = selected && (
    <OrderView
      key={selected.id}
      order={selected}
      speech={speech}
      onUpdate={(fn) => updateOrder(selected.id, fn)}
      onBack={mode === "desk" ? undefined : home}
    />
  );

  let body;
  if (mode === "desk") {
    body = (
      <div className="desk">
        <div className="desk-list">
          {list}
          {capture(false)}
        </div>
        <div className="desk-detail">
          {review || detail || (
            <section className="panel empty-detail">
              <h2>{orders.length ? "Pick an order" : "No orders yet"}</h2>
              <p className="hint">{orders.length
                ? "Its measurements, stage and every change show here. Tap a measurement to change it."
                : "Speak an order on the phone, or hold the button under the list."}</p>
              {orders.length > 0 && <p>Today: {counts.trials} trials, {counts.due} deliveries, {counts.overdue} overdue.</p>}
            </section>
          )}
        </div>
      </div>
    );
  } else if (view.kind === "review") {
    body = review;
  } else if (view.kind === "order") {
    body = detail || <p className="empty">Order not found.</p>;
  } else {
    // Phone: speaking comes first. Tablet: the list comes first, capture stays one tap away.
    body = mode === "phone" ? <>{capture(true)}{list}</> : <>{list}{capture(false)}</>;
  }

  return (
    <div className={`app mode-${mode}`}>
      <header className="top">
        <h1><span className="mark"><Icon name="scissors" /></span>TailorLoop</h1>
        <span className={`pill ${speech ? "ok" : ""}`}>{speech ? "Voice on" : "Typing mode"}</span>
      </header>
      <main>
        {saveError && <p className="error" role="alert">{saveError}</p>}
        {body}
      </main>
      <footer className="foot">Orders stay on this device. No audio is kept.</footer>
    </div>
  );
}
