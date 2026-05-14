import { addToCart } from "../services/cartService.js";
import { isAuthenticated } from "../services/authService.js";
import { formatCurrency } from "../utils/formatters.js";
import { escapeHtml, toast } from "../utils/dom.js";

function resolveAsset(path = "") {
  if (path.startsWith("http") || path.startsWith("../") || path.startsWith("/")) return path;
  return window.location.pathname.includes("/pages/") ? `../${path}` : path;
}

function pageHref(file, query = "") {
  const prefix = window.location.pathname.includes("/pages/") ? "" : "pages/";
  return `${prefix}${file}${query}`;
}

export function productCard(product) {
  const loggedIn = isAuthenticated();
  const stockLabel = product.stock > 10 ? "In stock" : product.stock > 0 ? "Low stock" : "Sold out";
  return `
    <article class="product-card" data-product-id="${escapeHtml(product.id)}">
      <div class="product-card__media">
        <a href="${pageHref("product-details.html", `?id=${encodeURIComponent(product.id)}`)}">
          <img src="${escapeHtml(resolveAsset(product.image))}" alt="${escapeHtml(product.title)}" loading="lazy">
        </a>
        <button class="icon-btn" data-favorite="${escapeHtml(product.id)}" aria-label="Save ${escapeHtml(product.title)}" style="position:absolute;top:12px;right:12px;">Save</button>
      </div>
      <div class="product-card__body">
        <span class="badge badge--warm">${escapeHtml(product.category_name || product.category)}</span>
        <h3 class="product-card__title mt-3">${escapeHtml(product.title)}</h3>
        <p class="product-card__description">${escapeHtml(product.description)}</p>
        <div class="product-card__meta">
          <span class="price">${formatCurrency(product.price)}</span>
          <span class="rating">Star ${product.rating}</span>
        </div>
        <div class="flex justify-between items-center gap-3">
          <span class="text-sm text-muted">${stockLabel}</span>
          ${loggedIn
            ? `<button class="btn btn--primary" data-add-to-cart="${escapeHtml(product.id)}" ${product.stock <= 0 ? "disabled" : ""}>Add</button>`
            : `<button class="btn btn--primary" data-guest-add="${escapeHtml(product.id)}">Login to Order</button>`
          }
        </div>
      </div>
    </article>
  `;
}

export function bindProductCards(products, scope = document) {
  scope.querySelectorAll("[data-add-to-cart]:not([data-bound])").forEach((button) => {
    button.setAttribute("data-bound", "");
    button.addEventListener("click", async () => {
      const product = products.find((item) => item.id === button.dataset.addToCart);
      if (!product) return;
      try {
        await addToCart(product);
        toast(`${product.title} added to your cart.`, "success");
      } catch {
        /* cart add failed silently */
      }
    });
  });
  scope.querySelectorAll("[data-guest-add]:not([data-bound])").forEach((button) => {
    button.setAttribute("data-bound", "");
    button.addEventListener("click", () => {
      const prefix = window.location.pathname.includes("/pages/") ? "" : "pages/";
      window.location.href = `${prefix}customer-login.html`;
    });
  });
  scope.querySelectorAll("[data-favorite]:not([data-bound])").forEach((button) => {
    button.setAttribute("data-bound", "");
    button.addEventListener("click", () => {
      const ids = JSON.parse(localStorage.getItem("artisan_oven_wishlist") || "[]");
      const id = button.dataset.favorite;
      const next = ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
      localStorage.setItem("artisan_oven_wishlist", JSON.stringify(next));
      button.textContent = next.includes(id) ? "Saved" : "Save";
      toast(next.includes(id) ? "Saved to wishlist." : "Removed from wishlist.");
    });
  });
}
