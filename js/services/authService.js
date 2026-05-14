import { apiGet, apiPost } from "./apiClient.js";
import { getCart, saveCart } from "./cartService.js";

const USER_KEY = "artisan_oven_user";

export function getStoredUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
}

export function isAuthenticated() {
  return !!getStoredUser();
}

export function clearStoredUser() {
  localStorage.removeItem(USER_KEY);
}

export async function register({ name, email, password, role = "customer" }) {
  const normalizedRole = role === "delivery" ? "delivery_staff" : role;
  const guestCart = getCart();
  const data = await apiPost("auth/register.php", { name, email, password, role: normalizedRole });
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  if (guestCart.length) {
    await saveCart(guestCart);
  }
  return data.user;
}

export async function login(email, password) {
  const guestCart = getCart();
  const data = await apiPost("auth/login.php", { email, password });
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  if (guestCart.length) {
    await saveCart(guestCart);
  }
  return data.user;
}

export async function logout() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("artisan_oven_cart");
  try {
    await apiPost("auth/logout.php");
  } catch {
    /* server logout best-effort */
  }
}

export async function resetPassword(email) {
  return apiPost("auth/forgot-password.php", { email });
}

export async function getUserProfile(uid) {
  const data = await apiGet("auth/session.php");
  return data.user;
}

export function watchAuth(callback) {
  apiGet("auth/session.php")
    .then((data) => {
      if (data.user) {
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      } else {
        localStorage.removeItem(USER_KEY);
      }
      callback(data.user);
    })
    .catch(() => {
      localStorage.removeItem(USER_KEY);
      callback(null);
    });
  return () => {};
}

export function requireRole(roles = []) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  const isAdminRequired = allowed.some((r) => ["admin", "delivery", "delivery_staff"].includes(r));
  return watchAuth((user) => {
    const role = user?.role === "delivery_staff" ? "delivery" : user?.role;
    if (!user || (allowed.length && !allowed.includes(role) && !allowed.includes(user.role))) {
      window.location.href = isAdminRequired ? "admin-login.html" : "customer-login.html";
    }
  });
}
