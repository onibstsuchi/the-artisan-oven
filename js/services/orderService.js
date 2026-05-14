import { clearCart, getCart, getCartTotals } from "./cartService.js";
import { apiGet, apiPost } from "./apiClient.js";

const ORDERS_KEY = "artisan_oven_orders";

function getLocalOrders() {
  try { return JSON.parse(localStorage.getItem(ORDERS_KEY)) || []; } catch { return []; }
}

export async function createOrder(payload) {
  const items = getCart();
  const data = await apiPost("orders/index.php", { ...payload, items });
  const order = {
    ...data.order,
    items,
    totals: data.order.totals || getCartTotals(items)
  };
  const next = [order, ...getLocalOrders()];
  localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
  await clearCart();
  return order;
}

export async function getOrder(idOrReference) {
  try {
    const data = await apiGet("orders/show.php", { id: idOrReference });
    return data.order;
  } catch {
    return getLocalOrders().find((order) => order.id === idOrReference || order.reference === idOrReference) || null;
  }
}

export function watchOrder(id, callback) {
  let active = true;
  const poll = async () => {
    if (!active) return;
    callback(await getOrder(id));
  };
  poll();
  const timer = setInterval(poll, 10000);
  return () => { active = false; clearInterval(timer); };
}

export async function getOrders() {
  try {
    const data = await apiGet("orders/index.php");
    return data.orders;
  } catch {
    return getLocalOrders();
  }
}
