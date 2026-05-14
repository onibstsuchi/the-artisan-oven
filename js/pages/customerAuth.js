/**
 * Customer Authentication Page Module
 * Handles customer login, register, and forgot password forms.
 * Redirects admins/staff away from customer login.
 */
import { login, register, resetPassword, getStoredUser } from "../services/authService.js";
import { qs, toast } from "../utils/dom.js";

/* ── Redirect if already logged in ── */
const user = getStoredUser();
if (user) {
  if (user.role === "admin") {
    window.location.href = "admin.html";
  } else if (user.role === "delivery_staff" || user.role === "delivery") {
    window.location.href = "delivery.html";
  } else {
    window.location.href = "customer-dashboard.html";
  }
}

/* ── Toggle Password Visibility ── */
document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const wrap = btn.closest(".input-icon-wrap");
    const input = wrap?.querySelector("input[type='password'], input[type='text']");
    if (!input) return;
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    btn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
  });
});

/* ── Password Strength Indicator ── */
const strengthContainer = qs("#passwordStrength");
const passwordInput = qs("#regPassword");
if (strengthContainer && passwordInput) {
  strengthContainer.innerHTML = Array.from({ length: 4 }, () =>
    `<div class="password-strength__bar"></div>`
  ).join("");

  passwordInput.addEventListener("input", () => {
    const val = passwordInput.value;
    let score = 0;
    if (val.length >= 6) score++;
    if (val.length >= 10) score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/[0-9!@#$%^&*]/.test(val)) score++;

    const bars = strengthContainer.querySelectorAll(".password-strength__bar");
    bars.forEach((bar, i) => {
      bar.className = "password-strength__bar";
      if (i < score) {
        bar.classList.add(score <= 1 ? "is-active" : score <= 2 ? "is-medium" : "is-strong");
      }
    });
  });
}

/* ── Submit Helper ── */
function setLoading(form, loading) {
  const btn = form.querySelector("button[type='submit']");
  const text = btn?.querySelector(".btn__text");
  const loader = btn?.querySelector(".btn__loader");
  if (text) text.classList.toggle("loading", loading);
  if (loader) loader.classList.toggle("hidden", !loading);
  if (btn) btn.disabled = loading;
}

/* ── Login Form ── */
qs("#loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  setLoading(form, true);

  try {
    const user = await login(data.email, data.password);

    // Prevent admin/staff from using customer login
    if (!user || user.role === "admin" || user.role === "delivery_staff") {
      toast("Please use the Staff Portal for admin and delivery accounts.", "danger");
      setLoading(form, false);
      return;
    }

    toast("Welcome back! Redirecting...", "success");
    setTimeout(() => {
      window.location.href = "customer-dashboard.html";
    }, 600);
  } catch (error) {
    toast(error.message, "danger");
    setLoading(form, false);
  }
});

/* ── Register Form ── */
qs("#registerForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  setLoading(form, true);

  try {
    await register({ ...data, role: "customer" });
    toast("Your bakery account is ready! Redirecting...", "success");
    setTimeout(() => {
      window.location.href = "customer-dashboard.html";
    }, 600);
  } catch (error) {
    toast(error.message, "danger");
    setLoading(form, false);
  }
});

/* ── Forgot Password Form ── */
qs("#forgotForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.currentTarget));
  try {
    await resetPassword(data.email);
    toast("Password reset instructions sent.", "success");
  } catch (error) {
    toast(error.message || "Could not send reset email.", "danger");
  }
});
