import { getCart, getCartTotals, updateCartQuantity } from "../services/cartService.js";
import { formatCurrency } from "../utils/formatters.js";
import { escapeHtml } from "../utils/dom.js";

function resolveAsset(path = "") {
  if (path.startsWith("http") || path.startsWith("../") || path.startsWith("/")) return path;
  return window.location.pathname.includes("/pages/") ? `../${path}` : path;
}

export function renderCartDrawer(container = document.querySelector("#cartSidebar")) {
  if (!container) return;
  const items = getCart();
  const totals = getCartTotals(items);
  container.innerHTML = `
    <div class="flex justify-between items-center">
      <h2>Your Bag</h2>
      <button class="icon-btn" data-cart-close aria-label="Close cart">x</button>
    </div>
    <div class="mt-6">
      ${items.length ? items.map((item) => `
        <div class="cart-item">
          <img src="${escapeHtml(resolveAsset(item.image))}" alt="${escapeHtml(item.title)}" loading="lazy">
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <p>${formatCurrency(item.price)}</p>
            <div class="quantity-control mt-2">
              <button data-cart-dec="${item.id}">-</button>
              <span>${item.quantity}</span>
              <button data-cart-inc="${item.id}">+</button>
            </div>
          </div>
          <strong>${formatCurrency(item.price * item.quantity)}</strong>
        </div>
      `).join("") : "<p>Your cart is waiting for something buttery.</p>"}
    </div>
    <div class="mt-8">
      <div class="flex justify-between"><span>Total Items</span><strong>${totals.totalItems}</strong></div>
      <div class="flex justify-between mt-2"><span>Subtotal</span><strong>${formatCurrency(totals.subtotal)}</strong></div>
      ${totals.discount ? `<div class="flex justify-between mt-2"><span>Discount</span><strong>-${formatCurrency(totals.discount)}</strong></div>` : ""}
      <div class="flex justify-between mt-2"><span>Delivery Fee</span><strong>${formatCurrency(totals.delivery)}</strong></div>
      <div class="flex justify-between mt-2"><span>Estimated Tax</span><strong>${formatCurrency(totals.estimatedTax)}</strong></div>
      <div class="flex justify-between mt-3"><span>Total Amount</span><strong>${formatCurrency(totals.total)}</strong></div>
      <a class="btn btn--primary btn--block mt-6 ${items.length ? "" : "is-disabled"}" href="${items.length ? (window.location.pathname.includes("/pages/") ? "checkout.html" : "pages/checkout.html") : "#"}" ${items.length ? "" : "aria-disabled=\"true\""}>Checkout</a>
    </div>
  `;
  container.querySelector("[data-cart-close]")?.addEventListener("click", () => container.classList.remove("is-open"));
  container.querySelectorAll("[data-cart-inc]").forEach((button) => {
    button.addEventListener("click", async () => {
      const item = getCart().find((entry) => entry.id === button.dataset.cartInc);
      if (!item) return;
      try { await updateCartQuantity(item.id, item.quantity + 1); } catch { /* ignore */ }
      renderCartDrawer(container);
    });
  });
  container.querySelectorAll("[data-cart-dec]").forEach((button) => {
    button.addEventListener("click", async () => {
      const item = getCart().find((entry) => entry.id === button.dataset.cartDec);
      if (!item) return;
      try { await updateCartQuantity(item.id, item.quantity - 1); } catch { /* ignore */ }
      renderCartDrawer(container);
    });
  });
}

let cartBound = false;

export function bindCartDrawer() {
  if (cartBound) return;
  cartBound = true;
  const drawer = document.querySelector("#cartSidebar");
  document.querySelectorAll("[data-cart-open]").forEach((button) => {
    if (button.hasAttribute("data-cart-bound")) return;
    button.setAttribute("data-cart-bound", "");
    button.addEventListener("click", () => {
      renderCartDrawer(drawer);
      drawer?.classList.add("is-open");
    });
  });
  window.addEventListener("cart:changed", () => renderCartDrawer(drawer));
  renderCartDrawer(drawer);
}
