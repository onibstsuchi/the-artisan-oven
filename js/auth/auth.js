import { login, register, resetPassword, watchAuth } from "../services/authService.js";
import { qs, toast } from "../utils/dom.js";

export function bindAuthForms() {
  qs("#loginForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const user = await login(data.email, data.password);
      toast("Welcome back.", "success");
      if (!user) return;
      if (user.role === "admin") {
        window.location.href = "admin.html";
      } else if (["delivery", "delivery_staff"].includes(user.role)) {
        window.location.href = "delivery.html";
      } else {
        window.location.href = "customer-dashboard.html";
      }
    } catch (error) {
      toast(error.message, "danger");
    }
  });

  qs("#registerForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await register(data);
      toast("Your bakery account is ready.", "success");
      window.location.href = "customer-dashboard.html";
    } catch (error) {
      toast(error.message, "danger");
    }
  });

  qs("#forgotForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await resetPassword(data.email);
      toast("Password reset instructions sent.", "success");
    } catch (error) {
      toast(error.message || "Could not send reset email.", "danger");
    }
  });
}

export function bindAuthState() {
  watchAuth((user) => {
    document.querySelectorAll("[data-user-name]").forEach((node) => {
      node.textContent = user?.name || "Guest";
    });
  });
}
