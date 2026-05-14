import "../app.js";
import { getProducts } from "../services/productService.js";
import { productCard, bindProductCards } from "../components/productCard.js";
import { qs } from "../utils/dom.js";

let allProducts = [];
let initialized = false;

function applyUrlFilters() {
  const params = new URLSearchParams(window.location.search);
  const category = params.get("category");
  const categoryFilter = qs("#categoryFilter");
  if (category && categoryFilter) categoryFilter.value = category;
}

async function renderProducts() {
  const params = new URLSearchParams(window.location.search);
  const filters = {
    category: qs("#categoryFilter")?.value || params.get("category") || "",
    search: qs("#searchInput")?.value || "",
    sortBy: qs("#sortSelect")?.value || "title"
  };
  const list = qs("#productsGrid");
  if (!list) return;
  list.innerHTML = `<div class="skeleton skeleton-card"></div><div class="skeleton skeleton-card"></div><div class="skeleton skeleton-card"></div>`;
  try {
    allProducts = await getProducts(filters);
    list.innerHTML = allProducts.map(productCard).join("") || `<div class="glass-panel"><h2>No pastries found</h2><p>Try a softer search or a different category.</p></div>`;
    bindProductCards(allProducts, list);
  } catch (error) {
    list.innerHTML = `<div class="glass-panel"><h2>Catalog unavailable</h2><p>${error.message}</p></div>`;
  }
}

function initProductsPage() {
  if (initialized) return;
  initialized = true;

  applyUrlFilters();
  ["#categoryFilter", "#sortSelect", "#searchInput"].forEach((selector) => {
    document.addEventListener("input", (event) => {
      if (event.target.matches(selector)) renderProducts();
    });
    document.addEventListener("change", (event) => {
      if (event.target.matches(selector)) renderProducts();
    });
  });

  renderProducts();
}

initProductsPage();
