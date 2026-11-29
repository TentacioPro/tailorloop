import { tokenize } from "./numbers";
import { STAGES, type Change, type Order, type Stage } from "./types";
import { iso } from "./dates";

const STAGE_WORDS: Record<string, Stage> = {
  cutting: "cutting", cut: "cutting", vettiyachu: "cutting", vetti: "cutting",
  trial: "trial", fitting: "trial",
  alteration: "alteration", alter: "alteration", maathu: "alteration", maatthu: "alteration", maathanum: "alteration",
  ready: "ready", mudinjiduchu: "ready", mudinjathu: "ready", rediyaa: "ready",
  delivered: "delivered", kuduthachu: "delivered", koduthachu: "delivered", kuduthutten: "delivered",
};

export function parseStage(text: string): Stage | undefined {
  for (const t of tokenize(text)) if (t in STAGE_WORDS) return STAGE_WORDS[t];
  return undefined;
}

export function setStage(order: Order, stage: Stage, spoken: string, now: Date = new Date()): Order {
  if (order.stage === stage) return order;
  const change: Change = {
    id: `${now.getTime().toString(36)}-stage`, at: now.toISOString(), kind: "stage",
    field: "stage", old: order.stage, new: stage, spoken,
  };
  return { ...order, stage, changes: [...order.changes, change] };
}

export function nextStage(stage: Stage): Stage {
  const i = STAGES.indexOf(stage);
  return STAGES[Math.min(i + 1, STAGES.length - 1)];
}

export interface DayBrief {
  trials: Order[];
  deliveries: Order[];
  overdue: Order[];
}

/** "Inniki enna?" — today's trials and deliveries, plus overdue undelivered orders. */
export function dayBrief(orders: Order[], ref: Date = new Date()): DayBrief {
  const today = iso(ref);
  const open = orders.filter((o) => o.stage !== "delivered");
  return {
    trials: open.filter((o) => o.trialDate === today),
    deliveries: open.filter((o) => o.deliveryDate === today),
    overdue: open.filter((o) => o.deliveryDate !== undefined && o.deliveryDate < today),
  };
}
