import "../app.js";
import { requireRole } from "../services/authService.js";
import { getProducts } from "../services/productService.js";
import { getOrders } from "../services/orderService.js";
import { apiGet } from "../services/apiClient.js";
import { formatCurrency } from "../utils/formatters.js";
import { qs } from "../utils/dom.js";

requireRole(["admin"]);

async function renderDashboard() {
  try {
    const [products, orders] = await Promise.all([getProducts(), getOrders()]);
    const analytics = await apiGet("admin/analytics.php").then((data) => data.analytics).catch(() => null);
    const revenue = analytics?.revenue ?? orders?.reduce((sum, order) => sum + (order.totals?.total || Number(order.total) || 0), 0) ?? 0;
    const lowStock = (products || []).filter((product) => product.stock <= 10);
    const kpis = qs("#adminKpis");
    const table = qs("#adminTable");
    if (kpis) kpis.innerHTML = `
      <div class="dashboard-card"><p>Revenue</p><div class="dashboard-card__value">${formatCurrency(revenue)}</div></div>
      <div class="dashboard-card"><p>Orders</p><div class="dashboard-card__value">${analytics?.orders ?? (orders || []).length}</div></div>
      <div class="dashboard-card"><p>Low stock</p><div class="dashboard-card__value">${analytics?.lowStock ?? lowStock.length}</div></div>
      <div class="dashboard-card"><p>Best rating</p><div class="dashboard-card__value">${analytics?.bestRating ?? Math.max(...products.map((p) => p.rating), 0)}</div></div>
    `;
    if (table) table.innerHTML = (products || []).map((product) => `
      <tr><td>${product.title}</td><td>${product.category_name || product.category}</td><td>${product.stock}</td><td>${formatCurrency(product.price)}</td><td><span class="badge ${product.stock <= 10 ? "badge--danger" : "badge--success"}">${product.stock <= 10 ? "Low" : "Available"}</span></td></tr>
    `).join("");
  } catch (error) {
    console.error("Dashboard render failed:", error);
  }
}

renderDashboard().catch(() => {});
