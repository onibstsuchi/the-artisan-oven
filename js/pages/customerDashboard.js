import { getStoredUser } from "../services/authService.js";
import { getProducts } from "../services/productService.js";
import { getOrders } from "../services/orderService.js";
import { getCart, getCartTotals } from "../services/cartService.js";
import { productCard, bindProductCards } from "../components/productCard.js";
import { bindCartDrawer } from "../components/cartDrawer.js";
import { renderCustomerNavbar, bindCustomerNavbar } from "../components/navbar.js";
import { hydrateCart } from "../services/cartService.js";
import { formatCurrency, normalizeStatus } from "../utils/formatters.js";
import { qs, toast, observeReveals } from "../utils/dom.js";

/* ── Auth Guard — redirect if not logged in ── */
(function guardDashboard() {
  const user = getStoredUser();
  if (!user || user.role === "admin" || user.role === "delivery_staff" || user.role === "delivery") {
    window.location.href = "customer-login.html";
    return;
  }
})();

/* ── Guard: prevent double-init ── */
let initialized = false;

/* ── Welcome Section ── */
function renderWelcome() {
  const user = getStoredUser();
  if (!user) return;
  const nameEl = qs("#dashUserName");
  if (nameEl) {
    const firstName = user.name?.split(" ")[0] || "there";
    nameEl.textContent = `Welcome back, ${firstName}!`;
  }
  const profileBtn = qs("#dashProfileBtn");
  if (profileBtn && user.name) {
    const profileSpan = profileBtn.querySelector("span:last-child");
    if (profileSpan) profileSpan.textContent = user.name.split(" ")[0] || "My Profile";
  }
}

/* ── Stats Section ── */
function renderStats(orders) {
  const orderCount = qs("#dashOrderCount");
  const activeOrders = qs("#dashActiveOrders");
  const cartItems = qs("#dashCartItems");
  if (orderCount) orderCount.textContent = String(orders?.length || 0);
  const active = orders?.filter((o) => !["delivered", "cancelled"].includes(o.status?.toLowerCase())) || [];
  if (activeOrders) activeOrders.textContent = String(active.length);
  const cart = getCart();
  if (cartItems) cartItems.textContent = String(cart.reduce((sum, item) => sum + item.quantity, 0));
}

/* ── Featured Products ── */
async function renderFeatured() {
  const container = qs("#dashFeaturedProducts");
  if (!container) return;
  try {
    const products = await getProducts({ trending: true, limit: 4 });
    if (!products || !products.length) {
      container.innerHTML = `<p class="text-muted">No featured pastries available right now.</p>`;
      return;
    }
    container.innerHTML = products.map(productCard).join("");
    bindProductCards(products, container);
  } catch {
    container.innerHTML = `<p class="text-muted">Unable to load featured pastries.</p>`;
  }
}

/* ── Recent Orders ── */
async function renderRecentOrders() {
  const container = qs("#dashRecentOrders");
  if (!container) return;
  try {
    const orders = await getOrders();
    if (!orders || !orders.length) {
      container.innerHTML = `<p class="text-muted">No recent orders yet. Start by browsing our pastries!</p>`;
      return;
    }
    const recent = orders.slice(0, 5);
    container.innerHTML = recent.map((order) => `
      <div class="dash-order-item">
        <div class="dash-order-item__info">
          <strong>${order.reference || "Order"}</strong>
          <span class="text-sm text-muted">${order.items ? order.items.length + " items" : ""} · ${formatCurrency(order.total || order.totals?.total || 0)}</span>
        </div>
        <span class="status-badge status-badge--${normalizeStatus(order.status)}">${order.status || "Pending"}</span>
      </div>
    `).join("");
  } catch {
    container.innerHTML = `<p class="text-muted">Unable to load orders.</p>`;
  }
}

/* ── Cart Summary ── */
function renderCartSummary() {
  const container = qs("#dashCartSummary");
  if (!container) return;
  const items = getCart();
  if (!items || !items.length) {
    container.innerHTML = `<p class="text-muted">Your cart is empty.</p>`;
    return;
  }
  const totals = getCartTotals(items);
  container.innerHTML = `
    <div class="dash-cart-summary__items">
      ${items.slice(0, 3).map((item) => `
        <div class="dash-cart-summary__row">
          <span>${item.title} × ${item.quantity}</span>
          <span>${formatCurrency(item.price * item.quantity)}</span>
        </div>
      `).join("")}
      ${items.length > 3 ? `<p class="text-xs text-muted">+${items.length - 3} more items</p>` : ""}
    </div>
    <div class="dash-cart-summary__total mt-3">
      <span>Total</span>
      <strong>${formatCurrency(totals.total)}</strong>
    </div>
    <a class="btn btn--primary btn--block mt-4" href="checkout.html">Checkout</a>
  `;
}

/* ── Track Order Form ── */
function bindTrackForm() {
  const form = qs("#dashTrackForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ref = new FormData(form).get("reference");
    if (ref) {
      window.location.href = `track-order.html?order=${encodeURIComponent(ref)}`;
    }
  });
}

/* ── Initialize Dashboard ── */
async function initDashboard() {
  if (initialized) return;
  initialized = true;

  renderCustomerNavbar();
  bindCustomerNavbar();
  renderWelcome();

  let orders = [];
  try {
    orders = await getOrders();
  } catch {
    /* orders unavailable */
  }

  renderStats(orders);
  renderCartSummary();
  bindTrackForm();
  observeReveals();
  bindCartDrawer();
  hydrateCart().catch(() => {});

  await Promise.all([
    renderFeatured(),
    renderRecentOrders()
  ]);
}

initDashboard();
