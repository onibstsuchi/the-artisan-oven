import { getProducts } from "../services/productService.js";
import { apiPost, apiPostForm } from "../services/apiClient.js";
import { formatCurrency } from "../utils/formatters.js";
import { escapeHtml, qs, toast } from "../utils/dom.js";

let initialized = false;
let isBinding = false;
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function resolveAsset(path = "") {
  if (!path) return "";
  if (path.startsWith("http") || path.startsWith("../") || path.startsWith("/")) return path;
  return `../${path}`;
}

function renderImagePreview(path) {
  const preview = qs("#productImagePreview");
  if (!preview) return;
  preview.innerHTML = path
    ? `<img src="${escapeHtml(resolveAsset(path))}" alt="Selected product preview" loading="lazy">`
    : "<span>No image selected</span>";
}

function bindImageUpload() {
  const uploadInput = qs("#productImageUpload");
  const imageInput = qs("#productImagePath");
  const removeButton = qs("#removeProductImage");
  if (initialized || !uploadInput || !imageInput) return;
  initialized = true;

  imageInput.addEventListener("input", () => renderImagePreview(imageInput.value.trim()));

  uploadInput.addEventListener("change", async () => {
    const file = uploadInput.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      uploadInput.value = "";
      toast("Upload a PNG, JPG, JPEG, or WEBP image up to 4MB.", "danger");
      return;
    }

    const formData = new FormData();
    formData.append("image", file);

    try {
      const data = await apiPostForm("admin/upload-image.php", formData);
      imageInput.value = data.image;
      renderImagePreview(data.image);
      toast("Image uploaded.", "success");
    } catch (error) {
      uploadInput.value = "";
      toast(error.message, "danger");
    }
  });

  removeButton?.addEventListener("click", () => {
    uploadInput.value = "";
    imageInput.value = "";
    renderImagePreview("");
  });
}

export async function bindProductManagement() {
  if (isBinding) return;
  isBinding = true;
  try {
    const table = qs("#productManagementTable");
    const form = qs("#productForm");
    bindImageUpload();

    const products = await getProducts().catch((error) => {
      toast(error.message, "danger");
      return [];
    });
  if (table) table.innerHTML = products.map((product) => `
    <tr data-product-id="${escapeHtml(product.id)}">
      <td class="editable-field" data-field="title">${escapeHtml(product.title)}</td>
      <td>${escapeHtml(product.category_name || product.category)}</td>
      <td class="editable-field" data-field="stock">${product.stock}</td>
      <td class="editable-field" data-field="price">${formatCurrency(product.price)}</td>
      <td>
        <span class="edit-actions">
          <button class="btn btn--primary btn--sm" data-edit-product="${escapeHtml(product.id)}">Edit</button>
          <button class="btn btn--primary btn--sm" data-save-product="${escapeHtml(product.id)}" style="display:none">Save</button>
          <button class="btn btn--ghost btn--sm" data-cancel-edit="${escapeHtml(product.id)}" style="display:none">Cancel</button>
        </span>
        <button class="btn btn--ghost btn--sm" data-archive-product="${escapeHtml(product.id)}">Archive</button>
      </td>
    </tr>
  `).join("");
  if (form && !form.hasAttribute("data-product-form-bound")) {
    form.setAttribute("data-product-form-bound", "");
    form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    apiPost("admin/products.php", data)
      .then(() => {
        toast("Product saved.", "success");
        event.currentTarget.reset();
        renderImagePreview("");
        bindProductManagement();
      })
      .catch((error) => toast(error.message, "danger"));
    });
  }
  table?.querySelectorAll("[data-edit-product]").forEach((button) => {
    button.addEventListener("click", () => {
      const tr = button.closest("tr");
      if (!tr || tr.classList.contains("is-editing")) return;
      tr.classList.add("is-editing");
      tr.querySelectorAll(".editable-field").forEach((td) => {
        const field = td.dataset.field;
        const text = td.textContent.trim();
        td.dataset.originalValue = text;
        if (field === "price") {
          const num = parseFloat(text.replace(/[^0-9.-]/g, "")) || 0;
          td.innerHTML = `<input class="input input--sm" type="number" step="0.01" min="0" value="${num}">`;
        } else if (field === "stock") {
          const num = parseInt(text, 10) || 0;
          td.innerHTML = `<input class="input input--sm" type="number" min="0" value="${num}">`;
        } else {
          td.innerHTML = `<input class="input input--sm" value="${escapeHtml(text)}">`;
        }
      });
      tr.querySelector("[data-edit-product]").style.display = "none";
      tr.querySelector("[data-save-product]").style.display = "";
      tr.querySelector("[data-cancel-edit]").style.display = "";
    });
  });
  table?.querySelectorAll("[data-cancel-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      const tr = button.closest("tr");
      if (!tr) return;
      tr.classList.remove("is-editing");
      tr.querySelectorAll(".editable-field").forEach((td) => {
        td.innerHTML = escapeHtml(td.dataset.originalValue || "");
        delete td.dataset.originalValue;
      });
      tr.querySelector("[data-edit-product]").style.display = "";
      tr.querySelector("[data-save-product]").style.display = "none";
      tr.querySelector("[data-cancel-edit]").style.display = "none";
    });
  });
  if (table && !table.hasAttribute("data-save-bound")) {
    table.setAttribute("data-save-bound", "");
    table.addEventListener("click", async (event) => {
      const saveBtn = event.target.closest("[data-save-product]");
      if (!saveBtn) return;
      const tr = saveBtn.closest("tr");
      if (!tr) return;
      const id = tr.dataset.productId;
      const updates = { action: "update", id };
      tr.querySelectorAll(".editable-field input").forEach((input) => {
        const td = input.closest(".editable-field");
        if (td) updates[td.dataset.field] = input.value;
      });
      try {
        await apiPost("admin/products.php", updates);
        toast("Product updated.", "success");
        bindProductManagement();
      } catch (error) {
        toast(error.message, "danger");
      }
    });
    }
    table?.querySelectorAll("[data-archive-product]").forEach((button) => {
      button.addEventListener("click", async () => {
        try {
          await apiPost("admin/products.php", { action: "delete", id: button.dataset.archiveProduct });
          toast("Product archived.", "success");
          bindProductManagement();
        } catch (error) {
          toast(error.message, "danger");
        }
      });
    });
  } finally {
    isBinding = false;
  }
}
