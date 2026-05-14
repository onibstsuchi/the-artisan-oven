/**
 * Admin Authentication Page Module
 * Handles admin/delivery_staff login ONLY.
 * Rejects customer accounts with a clear error.
 */
import { login, getStoredUser } from "../services/authService.js";
import { qs, toast } from "../utils/dom.js";

/* ── Redirect if already logged in as admin/staff ── */
const user = getStoredUser();
if (user) {
  if (user.role === "admin") {
    window.location.href = "admin.html";
  } else if (user.role === "delivery_staff" || user.role === "delivery") {
    window.location.href = "delivery.html";
  }
  // If customer role, allow them to stay and re-login as admin if needed
}

/* ── Toggle Password Visibility ── */
document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const wrap = btn.closest(".input-icon-wrap");
    const input = wrap?.querySelector("input[type='password'], input[type='text']");
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
  });
});

/* ── Error Display ── */
const errorBox = qs("#adminError");
const errorText = qs("#adminErrorText");

function showError(message) {
  if (errorBox && errorText) {
    errorText.textContent = message;
    errorBox.classList.remove("hidden");
  }
}

function hideError() {
  errorBox?.classList.add("hidden");
}

/* ── Submit Helper ── */
function setLoading(form, loading) {
  const btn = form.querySelector("button[type='submit']");
  const text = btn?.querySelector(".btn__text");
  const loader = btn?.querySelector(".btn__loader");
  if (text) text.style.visibility = loading ? "hidden" : "visible";
  if (loader) loader.classList.toggle("hidden", !loading);
  if (btn) btn.disabled = loading;
}

/* ── Admin Login Form ── */
qs("#adminLoginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();
  const form = e.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  setLoading(form, true);

  try {
    const user = await login(data.email, data.password);

    // Only allow admin and delivery_staff roles
    if (!user || (user.role !== "admin" && user.role !== "delivery_staff")) {
      showError("This portal is for staff and admin accounts only. Please use the customer login.");
      setLoading(form, false);
      return;
    }

    toast("Access granted. Redirecting...", "success");
    setTimeout(() => {
      window.location.href = user?.role === "admin" ? "admin.html" : "delivery.html";
    }, 500);
  } catch (error) {
    showError(error.message || "Invalid credentials. Please try again.");
    setLoading(form, false);
  }
});
