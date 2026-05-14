export const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0
});

export function formatCurrency(value) {
  return currency.format(Number(value || 0));
}

export function normalizeStatus(status = "pending") {
  return String(status).toLowerCase().replace(/\s+/g, "-");
}

export function createOrderReference() {
  const date = new Date();
  const stamp = date.toISOString().slice(2, 10).replaceAll("-", "");
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `AO-${stamp}-${random}`;
}
