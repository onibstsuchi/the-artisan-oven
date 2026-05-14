import { renderCustomerNavbar, bindCustomerNavbar } from "../components/navbar.js";
import { bindCartDrawer } from "../components/cartDrawer.js";
import { hydrateCart } from "../services/cartService.js";

renderCustomerNavbar();
bindCustomerNavbar();
bindCartDrawer();
hydrateCart().catch(() => {});

const orderId = new URLSearchParams(location.search).get("order");
const trackLink = document.getElementById("trackLink");
if (orderId && trackLink) {
  trackLink.href = "track-order.html?order=" + encodeURIComponent(orderId);
}
