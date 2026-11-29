/** Orders live on the tailor's phone (IndexedDB). Export/import gives a backup. */
import { openDB, type IDBPDatabase } from "idb";
import type { Order } from "../domain/types";

let dbp: Promise<IDBPDatabase> | undefined;
function db() {
  dbp ??= openDB("tailorloop", 1, {
    upgrade(d) {
      d.createObjectStore("orders", { keyPath: "id" });
    },
  });
  return dbp;
}

export async function allOrders(): Promise<Order[]> {
  const list = (await (await db()).getAll("orders")) as Order[];
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function saveOrder(o: Order): Promise<void> {
  await (await db()).put("orders", o);
}
export async function exportJson(): Promise<string> {
  return JSON.stringify({ app: "tailorloop", version: 1, orders: await allOrders() }, null, 1);
}
export async function importJson(text: string): Promise<number> {
  const data = JSON.parse(text) as { orders?: Order[] };
  const orders = data.orders ?? [];
  for (const o of orders) await saveOrder(o);
  return orders.length;
}
