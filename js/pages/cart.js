import "../app.js";
import { getCart, getCartTotals, updateCartQuantity } from "../services/cartService.js";
import { formatCurrency } from "../utils/formatters.js";
import { escapeHtml, qs } from "../utils/dom.js";

function resolveAsset(path = "") {
  if (path.startsWith("http") || path.startsWith("../") || path.startsWith("/")) return path;
  return `../${path}`;
}

function renderCartPage() {
  const items = getCart();
  const totals = getCartTotals(items);
  const page = qs("#cartPage");
  if (!page) return;
  page.innerHTML = `
    <div class="grid grid-2 gap-8">
      <div class="glass-panel">
        <h1>Your Cart</h1>
        ${items.map((item) => `
          <div class="cart-item">
            <img src="${escapeHtml(resolveAsset(item.image))}" alt="${escapeHtml(item.title)}">
            <div><strong>${escapeHtml(item.title)}</strong><p>${formatCurrency(item.price)}</p></div>
            <div class="quantity-control"><button data-dec="${item.id}">-</button><span>${item.quantity}</span><button data-inc="${item.id}">+</button></div>
          </div>
        `).join("") || "<p class='mt-4'>Your cart is empty.</p>"}
      </div>
      <aside class="glass-panel">
        <h2>Order Summary</h2>
        <p class="mt-4 flex justify-between"><span>Total Items</span><strong>${totals.totalItems}</strong></p>
        <p class="mt-2 flex justify-between"><span>Subtotal</span><strong>${formatCurrency(totals.subtotal)}</strong></p>
        <p class="mt-2 flex justify-between"><span>Discount</span><strong>${formatCurrency(totals.discount)}</strong></p>
        <p class="mt-2 flex justify-between"><span>Delivery Fee</span><strong>${formatCurrency(totals.delivery)}</strong></p>
        <p class="mt-2 flex justify-between"><span>Estimated Tax</span><strong>${formatCurrency(totals.estimatedTax)}</strong></p>
        <h3 class="mt-6 flex justify-between"><span>Total Amount</span><span>${formatCurrency(totals.total)}</span></h3>
        <a class="btn btn--primary btn--block mt-6 ${items.length ? "" : "is-disabled"}" href="${items.length ? "checkout.html" : "#"}" ${items.length ? "" : "aria-disabled=\"true\""}>Continue to checkout</a>
      </aside>
    </div>
  `;
  page.querySelectorAll("[data-inc]").forEach((button) => button.addEventListener("click", async () => {
    const item = getCart().find((entry) => entry.id === button.dataset.inc);
    if (!item) return;
    try { await updateCartQuantity(item.id, item.quantity + 1); } catch { /* ignore */ }
    renderCartPage();
  }));
  page.querySelectorAll("[data-dec]").forEach((button) => button.addEventListener("click", async () => {
    const item = getCart().find((entry) => entry.id === button.dataset.dec);
    if (!item) return;
    try { await updateCartQuantity(item.id, item.quantity - 1); } catch { /* ignore */ }
    renderCartPage();
  }));
}

renderCartPage();
