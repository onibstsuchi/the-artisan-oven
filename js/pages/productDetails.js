import "../app.js";
import { getProduct, getProducts } from "../services/productService.js";
import { addToCart } from "../services/cartService.js";
import { isAuthenticated } from "../services/authService.js";
import { productCard, bindProductCards } from "../components/productCard.js";
import { formatCurrency } from "../utils/formatters.js";
import { qs, toast, escapeHtml } from "../utils/dom.js";

function resolveAsset(path = "") {
  if (path.startsWith("http") || path.startsWith("../") || path.startsWith("/")) return path;
  return `../${path}`;
}

async function renderDetails() {
  const id = new URLSearchParams(window.location.search).get("id") || "almond-croissant";
  const root = qs("#productDetail");
  if (!root) return;
  let product = null;
  try {
    product = await getProduct(id);
  } catch (error) {
    root.innerHTML = `<div class="glass-panel"><h1>Pastry unavailable</h1><p>${escapeHtml(error.message)}</p><a class="btn btn--primary mt-4" href="products.html">Back to pastries</a></div>`;
    return;
  }
  if (!product) {
    root.innerHTML = `<div class="glass-panel"><h1>Pastry not found</h1><a class="btn btn--primary mt-4" href="products.html">Back to pastries</a></div>`;
    return;
  }
  root.innerHTML = `
    <div class="grid grid-2 gap-8 items-center">
      <div class="glass-panel"><img src="${escapeHtml(resolveAsset(product.image))}" alt="${escapeHtml(product.title)}" loading="eager"></div>
      <div>
        <span class="badge badge--warm">${escapeHtml(product.category_name || product.category)}</span>
        <h1 class="mt-4">${escapeHtml(product.title)}</h1>
        <p class="mt-4">${escapeHtml(product.description)}</p>
        <div class="flex gap-4 items-center mt-6"><span class="price">${formatCurrency(product.price)}</span><span class="rating">★ ${product.rating || ""}</span></div>
        <p class="mt-3">${product.stock ?? 0} available today</p>
        <div class="flex gap-3 mt-6">
          <input class="input" id="qty" type="number" value="1" min="1" max="${product.stock ?? 0}" style="max-width:110px;">
          <button class="btn btn--primary" id="addDetail">${isAuthenticated() ? "Add to cart" : "Login to Order"}</button>
        </div>
        <div class="dashboard-grid mt-8">
          <div class="dashboard-card"><h3>Ingredients</h3><p>${product.ingredients?.join(", ") || ""}</p></div>
          <div class="dashboard-card"><h3>Flavors</h3><p>${product.flavors?.join(", ") || ""}</p></div>
        </div>
      </div>
    </div>
    <section class="section">
      <div class="section-header"><span class="section-header__label">Pair beautifully</span><h2>Related Pastries</h2></div>
      <div class="product-grid" id="relatedGrid"></div>
    </section>
  `;
  qs("#addDetail")?.addEventListener("click", async () => {
    if (!isAuthenticated()) {
      window.location.href = "customer-login.html";
      return;
    }
    const qtyInput = qs("#qty");
    try { await addToCart(product, Number(qtyInput?.value || 1)); } catch { /* ignore */ }
    toast(`${product.title} added to cart.`, "success");
  });
  let related = [];
  try {
    related = (await getProducts({ category: product.category })).filter((item) => item.id !== product.id).slice(0, 4);
  } catch { /* related unavailable */ }
  const relatedGrid = qs("#relatedGrid");
  if (relatedGrid) {
    relatedGrid.innerHTML = related.map(productCard).join("");
    bindProductCards(related, relatedGrid);
  }
}

renderDetails();
