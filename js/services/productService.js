import { apiGet } from "./apiClient.js";

export async function getProducts(filters = {}) {
  const data = await apiGet("products/index.php", {
    ...filters,
    featured: filters.featured ? 1 : undefined,
    trending: filters.trending ? 1 : undefined
  });
  return data.products;
}

export async function getProduct(id) {
  const data = await apiGet("products/show.php", { id });
  return data.product;
}

export function filterProducts(products, filters = {}) {
  const search = String(filters.search || "").toLowerCase();
  return products
    .filter((product) => !filters.category || product.category === filters.category)
    .filter((product) => !filters.featured || product.featured)
    .filter((product) => !filters.trending || product.trending)
    .filter((product) => !search || `${product.title} ${product.description} ${product.category} ${product.category_name || ""}`.toLowerCase().includes(search))
    .sort((a, b) => {
      if (filters.sortBy === "price-desc") return b.price - a.price;
      if (filters.sortBy === "price-asc") return a.price - b.price;
      if (filters.sortBy === "rating") return b.rating - a.rating;
      return a.title.localeCompare(b.title);
    })
    .slice(0, filters.limit || products.length);
}
