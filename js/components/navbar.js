import { getStoredUser, logout } from "../services/authService.js";

const NAV_ITEMS = [
  { label: "Dashboard", href: "customer-dashboard.html" },
  { label: "Pastries", href: "products.html" },
  { label: "Orders", href: "track-order.html" },
  { label: "View Cart", href: "cart.html" },
  { label: "Checkout", href: "checkout.html" },
];

const ADMIN_NAV_ITEMS = [
  { label: "Dashboard", href: "admin.html" },
  { label: "Storefront", href: "products.html" },
  { label: "Delivery", href: "delivery.html" },
];

function linkPrefix() {
  return window.location.pathname.includes("/pages/") ? "" : "pages/";
}

function getActiveLabel(items) {
  const page = window.location.pathname.split("/").pop() || "";
  for (const item of items) {
    const hrefPage = item.href.split("/").pop() || "";
    if (page === hrefPage) return item.label;
    if (item.href.includes("#") && page === item.href.split("#")[0]) return item.label;
  }
  return "";
}

function getProfileName() {
  const user = getStoredUser();
  return user?.name?.split(" ")[0] || user?.email?.split("@")[0] || "Customer";
}

function renderNavbar(headerId, navItems, activeLabel) {
  const header = document.getElementById(headerId);
  if (!header) return;
  if (header.dataset.navbarRendered === "true") return;

  header.dataset.navbarRendered = "true";
  header.classList.add("customer-header");

  const prefix = linkPrefix();
  const isAdmin = getStoredUser()?.role === "admin";
  const profileName = getProfileName();
  const firstHref = navItems[0]?.href || "#";
  const nameMarkup = isAdmin
    ? `<a class="customer-profile-name" id="${headerId}ProfileName" href="${prefix}admin.html">${profileName}</a>`
    : `<span class="customer-profile-name" id="${headerId}ProfileName">${profileName}</span>`;

  header.innerHTML = `
    <div class="container customer-navbar">
      <a href="${prefix}${firstHref}" class="brand">
        <span class="brand__mark">AO</span>
        <span>The Artisan Oven</span>
      </a>
      <nav class="customer-nav-links" id="${headerId}MobileMenu">
        ${navItems.map(item =>
          `<a class="customer-nav-link${activeLabel === item.label ? " is-active" : ""}" href="${prefix}${item.href}">${item.label}</a>`
        ).join("")}
      </nav>
      <div class="customer-nav-actions">
        ${nameMarkup}
        <button class="btn btn--ghost btn--sm" type="button" data-${headerId}-logout>Logout</button>
        <button class="customer-mobile-toggle" type="button" data-navbar-toggle="${headerId}" aria-label="Open navigation">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
    </div>
  `;
}

function bindNavbar(headerId) {
  const header = document.getElementById(headerId);
  if (!header || header.dataset.navbarBound === "true") return;
  header.dataset.navbarBound = "true";

  const menuToggle = header.querySelector(`[data-navbar-toggle="${headerId}"]`);
  if (menuToggle && !menuToggle.hasAttribute("data-menu-bound")) {
    menuToggle.setAttribute("data-menu-bound", "");
    menuToggle.addEventListener("click", () => {
      header.querySelector(`#${headerId}MobileMenu`)?.classList.toggle("is-open");
    });
  }

  if (!header.hasAttribute("data-scroll-bound")) {
    header.setAttribute("data-scroll-bound", "");
    window.addEventListener("scroll", () => header.classList.toggle("is-scrolled", window.scrollY > 12), { passive: true });
  }

  header.querySelectorAll(`[data-${headerId}-logout]`).forEach((button) => {
    if (button.hasAttribute("data-logout-bound")) return;
    button.setAttribute("data-logout-bound", "");
    button.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const user = getStoredUser();
      await logout();
      window.location.href = window.location.pathname.includes("/pages/") ? "../index.html" : "index.html";
    });
  });
}

export function renderCustomerNavbar() {
  renderNavbar("customer-header", NAV_ITEMS, getActiveLabel(NAV_ITEMS));
}

export function bindCustomerNavbar() {
  bindNavbar("customer-header");
}

export function renderAdminNavbar() {
  renderNavbar("admin-header", ADMIN_NAV_ITEMS, getActiveLabel(ADMIN_NAV_ITEMS));
}

export function bindAdminNavbar() {
  bindNavbar("admin-header");
}
