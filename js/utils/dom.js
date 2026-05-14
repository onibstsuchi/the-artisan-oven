export function qs(selector, scope = document) {
  return scope.querySelector(selector);
}

export function qsa(selector, scope = document) {
  return [...scope.querySelectorAll(selector)];
}

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  }[char]));
}

export function toast(message, type = "info") {
  const region = qs("#toastRegion") || document.body.appendChild(Object.assign(document.createElement("div"), {
    id: "toastRegion",
    className: "toast-region"
  }));
  const node = document.createElement("div");
  node.className = `toast toast--${type}`;
  node.textContent = message;
  region.appendChild(node);
  setTimeout(() => node.remove(), 3600);
}

export function observeReveals() {
  const revealNodes = qsa(".reveal, .animate-on-scroll");
  if (!revealNodes.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible", "visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });
  revealNodes.forEach((node) => observer.observe(node));
}
