import "../app.js";
import { getStoredUser } from "../services/authService.js";
import { apiGet, apiPost } from "../services/apiClient.js";
import { qs } from "../utils/dom.js";

async function loadProfile() {
  try {
    const data = await apiGet("customers/profile.php");
    const profile = data?.profile;
    if (!profile) return;
    const nameEl = qs("#profileName");
    const emailEl = qs("#profileEmail");
    const phoneEl = qs("#profilePhone");
    const addressEl = qs("#profileAddress");
    const roleEl = qs("#profileRole");
    const sinceEl = qs("#profileSince");
    if (nameEl) nameEl.value = profile.name || "";
    if (emailEl) emailEl.value = profile.email || "";
    if (phoneEl) phoneEl.value = profile.phone || "";
    if (addressEl) addressEl.value = profile.address || "";
    if (roleEl) roleEl.textContent = profile.role === "admin" ? "Administrator" : profile.role === "delivery_staff" ? "Delivery Staff" : "Customer";
    if (sinceEl) {
      const created = profile.created_at ? new Date(profile.created_at).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) : "—";
      sinceEl.textContent = created;
    }
  } catch (error) {
    const status = qs("#profileStatus");
    if (status) { status.textContent = "Failed to load profile."; status.className = "text-danger mt-4"; }
  }
}

async function saveProfile(event) {
  event.preventDefault();
  const btn = qs("#profileSaveBtn");
  if (!btn) return;
  btn.disabled = true;
  btn.textContent = "Saving…";
  const status = qs("#profileStatus");
  if (status) status.textContent = "";

  const nameEl = qs("#profileName");
  const emailEl = qs("#profileEmail");
  const phoneEl = qs("#profilePhone");
  const addressEl = qs("#profileAddress");
  if (!nameEl || !emailEl) return;

  const data = {
    name: nameEl.value.trim(),
    email: emailEl.value.trim(),
    phone: phoneEl?.value.trim() || "",
    address: addressEl?.value.trim() || "",
  };

  try {
    const result = await apiPost("customers/profile.php", data);
    const user = getStoredUser();
    if (user && result?.profile) {
      user.name = result.profile.name;
      user.email = result.profile.email;
      localStorage.setItem("artisan_oven_user", JSON.stringify(user));
    }
    if (status) { status.textContent = result?.message || "Profile saved."; status.className = "text-success mt-4"; }
  } catch (error) {
    if (status) { status.textContent = error.message || "Failed to save profile."; status.className = "text-danger mt-4"; }
  } finally {
    btn.disabled = false;
    btn.textContent = "Save Changes";
  }
}

let initialized = false;
function initProfilePage() {
  if (initialized) return;
  initialized = true;
  loadProfile();
  qs("#profileForm")?.addEventListener("submit", saveProfile);
}

initProfilePage();
