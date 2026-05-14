import { bindCartDrawer } from "./components/cartDrawer.js";
import { getStoredUser, logout } from "./services/authService.js";
import { hydrateCart } from "./services/cartService.js";
import { observeReveals } from "./utils/dom.js";
import { renderCustomerNavbar, bindCustomerNavbar, renderAdminNavbar, bindAdminNavbar } from "./components/navbar.js";

export function bootApp() {
  const adminHeader = document.getElementById("admin-header");
  const customerHeader = document.getElementById("customer-header");

  if (adminHeader) {
    renderAdminNavbar();
    bindAdminNavbar();
  } else if (customerHeader) {
    const user = getStoredUser();
    const isAdmin = user?.role === "admin";
    const isCustomer = user?.role === "customer";
    const page = window.location.pathname.split("/").pop() || "";
    const publicStorefrontPage = ["products.html", "product-details.html"].includes(page);

    if (!isCustomer && !isAdmin && !publicStorefrontPage) {
      window.location.href = "customer-login.html";
      return;
    }

    if (isAdmin && publicStorefrontPage) {
      customerHeader.id = "admin-header";
      renderAdminNavbar();
      bindAdminNavbar();
    } else if (isCustomer) {
      renderCustomerNavbar();
      bindCustomerNavbar();
    }
  } else {
    const header = document.querySelector("[data-site-header]");
    const menu = document.querySelector("[data-mobile-menu]");
    const menuToggle = document.querySelector("[data-menu-toggle]");
    if (menuToggle && !menuToggle.hasAttribute("data-menu-bound")) {
      menuToggle.setAttribute("data-menu-bound", "");
      menuToggle.addEventListener("click", () => menu?.classList.toggle("is-open"));
    }
    if (header && !header.hasAttribute("data-scroll-bound")) {
      header.setAttribute("data-scroll-bound", "");
      window.addEventListener("scroll", () => header.classList.toggle("is-scrolled", window.scrollY > 12), { passive: true });
    }
    document.querySelectorAll("[data-logout]").forEach((button) => {
      if (button.hasAttribute("data-logout-bound")) return;
      button.setAttribute("data-logout-bound", "");
      button.addEventListener("click", async (event) => {
        event.preventDefault();
        const user = getStoredUser();
        await logout();
        if (user?.role === "customer") {
          window.location.href = "../index.html";
        } else if (["admin", "delivery_staff", "delivery"].includes(user?.role || "")) {
          window.location.href = "admin-login.html";
        } else {
          window.location.href = "customer-login.html";
        }
      });
    });
  }

  bindCartDrawer();
  hydrateCart().catch(() => {});
  observeReveals();
}

bootApp();
