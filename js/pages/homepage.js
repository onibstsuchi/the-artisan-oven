/**
 * Homepage Module — The Artisan Oven
 * Public landing page — marketing-focused, no auth-aware navbar changes.
 */
import { getProducts } from "../services/productService.js";
import { productCard, bindProductCards } from "../components/productCard.js";
import { qs, toast, observeReveals } from "../utils/dom.js";

/* ── Cart badge for authenticated users (optional on landing page) ── */
/* ── Render Products ── */
async function renderHomeProducts() {
  const carousel = qs("#featuredCarousel");
  const trendingGrid = qs("#trendingProducts");

  try {
    const [featured, trending] = await Promise.all([
      getProducts({ featured: true }),
      getProducts({ trending: true, limit: 4 })
    ]);

    if (carousel) {
      carousel.innerHTML = featured.map(productCard).join("");
      bindProductCards(featured, carousel);
    }

    if (trendingGrid) {
      trendingGrid.innerHTML = trending.map(productCard).join("");
      bindProductCards(trending, trendingGrid);
    }
  } catch (error) {
    const message = `<div class="glass-panel text-center"><p class="text-muted">Pastries are loading — please ensure the API server is running.</p><p class="text-xs text-muted mt-2">${error.message}</p></div>`;
    if (carousel) carousel.innerHTML = message;
    if (trendingGrid) trendingGrid.innerHTML = message;
  }
}

/* ── Carousel Controls ── */
function bindCarousel() {
  const carousel = qs("#featuredCarousel");
  qs("[data-carousel-next]")?.addEventListener("click", () =>
    carousel?.scrollBy({ left: 340, behavior: "smooth" })
  );
  qs("[data-carousel-prev]")?.addEventListener("click", () =>
    carousel?.scrollBy({ left: -340, behavior: "smooth" })
  );
}

/* ── Newsletter ── */
function bindNewsletter() {
  qs("#newsletterForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    e.currentTarget.reset();
    toast("You're on the bakery letter list! 🥐", "success");
  });
}

/* ── Header Scroll Effect ── */
function bindHeaderScroll() {
  const header = qs("#siteHeader");
  if (!header) return;
  window.addEventListener("scroll", () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }, { passive: true });
}

/* ── Mobile Menu ── */
function bindMobileMenu() {
  const menu = qs("#mobileMenu");
  qs("[data-menu-toggle]")?.addEventListener("click", () =>
    menu?.classList.toggle("is-open")
  );
}

/* ── Disable Landing Page Navigation (UI-only buttons) ── */
function bindLandingUI() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-landing-ui]");
    if (!btn) return;
    e.preventDefault();
  });
}

/* ── Initialize ── */
let initialized = false;
if (!initialized) {
  initialized = true;
  bindHeaderScroll();
  bindMobileMenu();
  bindCarousel();
  bindNewsletter();
  bindLandingUI();
  renderHomeProducts();
  observeReveals();
}
