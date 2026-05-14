import "../app.js";
import { watchOrder } from "../services/orderService.js";
import { normalizeStatus } from "../utils/formatters.js";
import { qs } from "../utils/dom.js";

const statuses = ["Pending", "Confirmed", "Preparing", "Out for Delivery", "Delivered"];

function renderTimeline(order) {
  const current = statuses.indexOf(order?.status || "Pending");
  const resultEl = qs("#trackingResult");
  if (!resultEl) return;
  resultEl.innerHTML = order ? `
    <div class="glass-panel">
      <div class="flex justify-between items-center">
        <div><h2>${order.reference}</h2><p>Estimated delivery: ${order.estimatedDelivery || "45-70 minutes"}</p></div>
        <span class="status-badge status-badge--${normalizeStatus(order.status)}">${order.status}</span>
      </div>
      <div class="timeline mt-8">
        ${statuses.map((status, index) => `
          <div class="timeline__item ${index < current ? "is-complete" : ""} ${index === current ? "is-active" : ""}">
            <span class="timeline__dot">${index + 1}</span>
            <div><h3>${status}</h3><p>${index <= current ? "Updated by the bakery team." : "Waiting for this step."}</p></div>
          </div>
        `).join("")}
      </div>
    </div>
  ` : `<div class="glass-panel"><h2>No order found</h2><p>Enter the exact order reference from checkout.</p></div>`;
}

qs("#trackForm")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const reference = new FormData(event.currentTarget).get("reference");
  watchOrder(reference, renderTimeline);
});

const initial = new URLSearchParams(window.location.search).get("order");
if (initial) watchOrder(initial, renderTimeline);
