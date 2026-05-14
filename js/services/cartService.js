import { apiGet, apiPost } from "./apiClient.js";

const CART_KEY = "artisan_oven_cart";

export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

export async function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  await apiPost("cart/index.php", { action: "replace", items }).catch((error) => console.warn("Cart API sync failed.", error));
  window.dispatchEvent(new CustomEvent("cart:changed", { detail: { items } }));
  return items;
}

export async function addToCart(product, quantity = 1) {
  const items = getCart();
  const existing = items.find((item) => item.id === product.id);
  if (existing) existing.quantity += quantity;
  else items.push({
    id: product.id,
    title: product.title,
    price: product.price,
    image: product.image,
    quantity
  });
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  await apiPost("cart/index.php", { action: "add", productId: product.id, quantity }).catch(() => saveCart(items));
  window.dispatchEvent(new CustomEvent("cart:changed", { detail: { items } }));
  return items;
}

export function getCartTotals(items = getCart()) {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal >= 1500 ? Math.round(subtotal * 0.08) : 0;
  const delivery = subtotal >= 1200 || subtotal === 0 ? 0 : 120;
  const estimatedTax = 0;
  return { subtotal, discount, delivery, estimatedTax, totalItems, total: subtotal - discount + delivery + estimatedTax };
}

export async function updateCartQuantity(id, quantity) {
  const next = getCart()
    .map((item) => item.id === id ? { ...item, quantity: Math.max(0, quantity) } : item)
    .filter((item) => item.quantity > 0);
  return saveCart(next);
}

export async function clearCart() {
  localStorage.setItem(CART_KEY, JSON.stringify([]));
  await apiPost("cart/index.php", { action: "clear" }).catch(() => {});
  window.dispatchEvent(new CustomEvent("cart:changed", { detail: { items: [] } }));
  return [];
}

export async function hydrateCart() {
  try {
    const data = await apiGet("cart/index.php");
    const items = data.items || [];
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("cart:changed", { detail: { items } }));
    return items;
  } catch {
    return getCart();
  }
}
