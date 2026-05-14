import "../app.js";
import { requireRole } from "../services/authService.js";
import { apiGet, apiPost } from "../services/apiClient.js";
import { normalizeStatus } from "../utils/formatters.js";
import { qs, escapeHtml } from "../utils/dom.js";

requireRole(["delivery", "admin"]);

let isRendering = false;

async function renderDelivery() {
  if (isRendering) return;
  isRendering = true;
  try {
    const data = await apiGet("delivery/index.php").catch(() => ({ deliveries: [] }));
    const orders = data.deliveries || [];
    const list = qs("#deliveryList");
    if (!list) return;
    list.innerHTML = orders.map((order) => `
      <article class="dashboard-card">
        <div class="flex justify-between items-center">
          <div><h3>${order.reference}</h3><p>${escapeHtml(order.address || "Customer address pending")}</p></div>
          <span class="status-badge status-badge--${normalizeStatus(order.status)}">${order.status}</span>
        </div>
        <div class="flex gap-3 mt-4">
          <button class="btn btn--ghost" data-status="Preparing" data-order="${order.id}">Preparing</button>
          <button class="btn btn--primary" data-status="Out for Delivery" data-order="${order.id}">Out for Delivery</button>
          <button class="btn btn--secondary" data-status="Delivered" data-order="${order.id}">Delivered</button>
        </div>
      </article>
    `).join("") || `<div class="glass-panel"><h2>No active deliveries</h2><p>Completed routes will appear in delivery history.</p></div>`;
    list.querySelectorAll("[data-status]").forEach((button) => {
      button.addEventListener("click", async () => {
        try { await apiPost("delivery/index.php", { orderId: button.dataset.order, status: button.dataset.status }); } catch { /* ignore */ }
        renderDelivery();
      });
    });
  } finally {
    isRendering = false;
  }
}

renderDelivery();
