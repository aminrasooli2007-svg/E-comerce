
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const normalizeEndpoint = (endpoint) =>
  endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem("nik-market-refresh");

  if (!refreshToken) return null;

  try {
    const response = await fetch(
      `${API_BASE_URL}/accounts/refresh/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh: refreshToken }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.access) {
      throw new Error("Invalid refresh token");
    }

    localStorage.setItem("nik-market-token", data.access);

    if (data.refresh) {
      localStorage.setItem("nik-market-refresh", data.refresh);
    }

    return data.access;
  } catch {
    localStorage.removeItem("nik-market-token");
    localStorage.removeItem("nik-market-refresh");
    return null;
  }
}

async function apiRequest(endpoint, options = {}, retry = true) {
  const path = normalizeEndpoint(endpoint);

  const isPublic = [
    "/accounts/login/",
    "/accounts/register/",
    "/accounts/refresh/",
  ].includes(path);

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (isPublic) {
    delete headers.Authorization;
  } else {
    const token = localStorage.getItem("nik-market-token");

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (error) {
    console.error("Network Error:", error);
    throw new Error("ارتباط با سرور برقرار نشد.");
  }

  if (response.status === 401 && retry && !isPublic) {
    const newToken = await refreshAccessToken();

    if (newToken) {
      return apiRequest(path, options, false);
    }
  }

  const contentType = response.headers.get("content-type");
  const data = contentType?.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    console.error("API Error:", data);

    let message = "خطایی در ارتباط با سرور رخ داد.";

    if (data?.detail) {
      message = data.detail;
    } else if (data && typeof data === "object") {
      message = Object.entries(data)
        .map(([key, value]) => {
          const error = Array.isArray(value)
            ? value.join(" ")
            : String(value);

          return `${key}: ${error}`;
        })
        .join("\n");
    }

    throw new Error(message);
  }

  return data;
}

const api = {
  get: (endpoint) => apiRequest(endpoint),

  post: (endpoint, body) =>
    apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  put: (endpoint, body) =>
    apiRequest(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  patch: (endpoint, body) =>
    apiRequest(endpoint, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  delete: (endpoint) =>
    apiRequest(endpoint, {
      method: "DELETE",
    }),
};

export default api;
