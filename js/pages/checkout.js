import "../app.js";
import { getCart, getCartTotals } from "../services/cartService.js";
import { createOrder } from "../services/orderService.js";
import { formatCurrency } from "../utils/formatters.js";
import { escapeHtml, qs, toast } from "../utils/dom.js";

let step = 0;
let submitting = false;
const checkoutData = { paymentMethod: "cod" };
const steps = ["Shipping", "Address", "Payment", "Review", "Confirmation"];

function renderStep() {
  const items = getCart();
  const totals = getCartTotals(items);
  const progressEl = qs("#checkoutProgress");
  const stepEl = qs("#checkoutStep");
  if (!progressEl || !stepEl) return;
  progressEl.innerHTML = steps.map((label, index) => `<span class="badge ${index <= step ? "badge--warm" : ""}">${index + 1}. ${label}</span>`).join("");
  stepEl.innerHTML = [
    `<div class="form-row"><div class="field"><label>Name</label><input class="input" name="name" value="${escapeHtml(checkoutData.name || "")}" required></div><div class="field"><label>Phone</label><input class="input" name="phone" value="${escapeHtml(checkoutData.phone || "")}" required></div></div>`,
    `<div class="field"><label>Delivery Address</label><textarea class="textarea" name="address" required>${escapeHtml(checkoutData.address || "")}</textarea></div>`,
    `<div class="form-row"><label class="glass-panel"><input type="radio" name="paymentMethod" value="cod" ${checkoutData.paymentMethod === "cod" ? "checked" : ""}> Cash on Delivery</label><label class="glass-panel"><input type="radio" name="paymentMethod" value="gcash" ${checkoutData.paymentMethod === "gcash" ? "checked" : ""}> GCash-style Payment</label></div>`,
    `<div class="glass-panel"><h2>Review Order</h2><p class="mt-2">${escapeHtml(checkoutData.name || "")} - ${escapeHtml(checkoutData.phone || "")}</p><p>${escapeHtml(checkoutData.address || "")}</p>${items.map((item) => `<p class="flex justify-between mt-2"><span>${item.quantity} x ${escapeHtml(item.title)}</span><strong>${formatCurrency(item.price * item.quantity)}</strong></p>`).join("")}<h3 class="mt-6 flex justify-between"><span>Total</span><span>${formatCurrency(totals.total)}</span></h3></div>`,
    `<div class="glass-panel text-center"><h2>Ready to place your order</h2><p class="mt-3">Your order reference and delivery estimate will appear after confirmation.</p></div>`
  ][step];
  const backBtn = qs("#backStep");
  const nextBtn = qs("#nextStep");
  if (backBtn) backBtn.disabled = step === 0;
  if (nextBtn) {
    nextBtn.disabled = submitting;
    nextBtn.textContent = step === steps.length - 1 ? "Place order" : "Continue";
  }
}

function persistVisibleFields(form) {
  Object.assign(checkoutData, Object.fromEntries(new FormData(form)));
}

qs("#checkoutForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!getCart().length) {
    toast("Your cart is empty.", "danger");
    window.location.href = "products.html";
    return;
  }
  persistVisibleFields(event.currentTarget);
  if (step < steps.length - 1) {
    step += 1;
    renderStep();
    return;
  }
  if (submitting) return;
  submitting = true;
  const nextBtn = qs("#nextStep");
  if (nextBtn) nextBtn.disabled = true;
  try {
    const order = await createOrder(checkoutData);
    toast(`Order ${order.reference} confirmed.`, "success");
    window.location.href = `confirmation.html?order=${encodeURIComponent(order.id || order.reference)}`;
  } catch (error) {
    toast(error.message, "danger");
    submitting = false;
    if (nextBtn) nextBtn.disabled = false;
  }
});

qs("#backStep")?.addEventListener("click", () => {
  persistVisibleFields(qs("#checkoutForm"));
  step = Math.max(0, step - 1);
  renderStep();
});

renderStep();
