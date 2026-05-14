function apiPath(path) {
  const base = window.location.pathname.includes("/pages/") ? ".." : ".";
  return `${base}/api/${path.replace(/^\/+/, "")}`;
}

export async function apiGet(path, params = {}) {
  const url = new URL(apiPath(path), window.location.href);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });
  const response = await fetch(url, { credentials: "include" });
  return parseResponse(response);
}

export async function apiPost(path, body = {}) {
  const response = await fetch(apiPath(path), {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
    body: JSON.stringify(body)
  });
  return parseResponse(response);
}

export async function apiPostForm(path, formData) {
  const response = await fetch(apiPath(path), {
    method: "POST",
    credentials: "include",
    headers: { "X-Requested-With": "fetch" },
    body: formData
  });
  return parseResponse(response);
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({ ok: false, message: "Invalid API response." }));
  if (!response.ok || data.ok === false) {
    throw new Error(data.message || `API request failed with ${response.status}.`);
  }
  return data;
}
