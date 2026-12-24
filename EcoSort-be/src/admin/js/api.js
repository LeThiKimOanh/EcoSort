/**
 * Backend API URL.
 *
 * Khi mở HTML admin bằng Live Server (vd. :5500) hoặc Vite (:5173), request gửi tới cùng cổng
 * sẽ không phải Express → hay gặp 405. Ghi đè: window.ECOSORT_API_BASE = "http://127.0.0.1:3000/api"
 * Hoặc: mở trực tiếp từ máy chủ Node: http://localhost:PORT/admin/views/portal.html
 */
function resolveBaseApi() {
  if (typeof window === "undefined") {
    return "/api";
  }
  const custom = String(window.ECOSORT_API_BASE || "").trim();
  if (custom) {
    const s = custom.replace(/\/$/, "");
    return s.endsWith("/api") ? s : `${s}/api`;
  }

  const { protocol, hostname, port } = window.location;
  const proto = protocol === "https:" ? "https:" : "http:";
  const effectivePort =
    port || (protocol === "https:" ? "443" : protocol === "http:" ? "80" : "");

  const staticPorts = new Set(["5500", "5501", "8080", "5173", "4173"]);

  const backendPort =
    String(window.ECOSORT_BACKEND_PORT || "3000").trim() || "3000";
  // Trang được mở bằng Live Server/Vite (cổng tĩnh) → API nằm ở backend Express cùng host, cổng 3000.
  // Dùng chính hostname đang mở (localhost, 127.0.0.1 hoặc IP LAN) nên không phụ thuộc IP cố định.

  if (staticPorts.has(effectivePort)) {
    return `${proto}//${hostname}:${backendPort}/api`;
  }

  return `${window.location.protocol}//${window.location.host}/api`;
}

const BASE_API = resolveBaseApi();
const API_REQUEST_TIMEOUT_MS = 15000;
const API_GET_CACHE_TTL_MS = 30000;
const apiGetCache = new Map();

async function cachedGet(url, fetcher) {
  const now = Date.now();
  const cached = apiGetCache.get(url);
  if (cached?.expiresAt > now) return cached.data;

  if (cached?.pending) return cached.pending;

  const pending = Promise.resolve()
    .then(fetcher)
    .then((data) => {
      apiGetCache.set(url, {
        data,
        expiresAt: Date.now() + API_GET_CACHE_TTL_MS,
      });
      return data;
    })
    .catch((error) => {
      apiGetCache.delete(url);
      throw error;
    });

  apiGetCache.set(url, { pending });
  return pending;
}

async function fetchWithTimeout(
  url,
  options = {},
  timeoutMs = API_REQUEST_TIMEOUT_MS,
) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Máy chủ phản hồi quá lâu. Vui lòng thử lại.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

const ADMIN_JWT_STORAGE = "ecosort_admin_jwt";
const ADMIN_EMAIL_STORAGE = "ecosort_admin_email";
const ADMIN_PROFILE_STORAGE = "ecosort_admin_profile";
let adminMeRequest = null;

function getStoredAdminJwt() {
  try {
    return sessionStorage.getItem(ADMIN_JWT_STORAGE) || "";
  } catch {
    return "";
  }
}

function setStoredAdminJwt(token, emailHint) {
  try {
    if (token && String(token).trim()) {
      const nextToken = String(token).trim();
      if (sessionStorage.getItem(ADMIN_JWT_STORAGE) !== nextToken) {
        sessionStorage.removeItem(ADMIN_PROFILE_STORAGE);
        adminMeRequest = null;
      }
      sessionStorage.setItem(ADMIN_JWT_STORAGE, nextToken);
      if (emailHint)
        sessionStorage.setItem(ADMIN_EMAIL_STORAGE, String(emailHint));
    } else {
      sessionStorage.removeItem(ADMIN_JWT_STORAGE);
      sessionStorage.removeItem(ADMIN_EMAIL_STORAGE);
      sessionStorage.removeItem(ADMIN_PROFILE_STORAGE);
      adminMeRequest = null;
    }
  } catch {
    /* ignore */
  }
}

function getStoredAdminProfile() {
  try {
    const profile = sessionStorage.getItem(ADMIN_PROFILE_STORAGE);
    return profile ? JSON.parse(profile) : null;
  } catch {
    return null;
  }
}

function setStoredAdminProfile(profile) {
  try {
    if (profile && typeof profile === "object") {
      sessionStorage.setItem(ADMIN_PROFILE_STORAGE, JSON.stringify(profile));
    }
  } catch {
    /* ignore */
  }
}

function clearStoredAdminSession() {
  setStoredAdminJwt("");
}

function getAdminMe() {
  if (!adminMeRequest) {
    const pendingRequest = adminAuthRequest("/me");
    adminMeRequest = pendingRequest;
    const clearPendingRequest = () => {
      if (adminMeRequest === pendingRequest) adminMeRequest = null;
    };
    pendingRequest.then(clearPendingRequest, clearPendingRequest);
  }
  return adminMeRequest;
}

async function request(url, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  const execute = async () => {
    try {
      const isFormData = options.body instanceof FormData;

      const token = getStoredAdminJwt();
      const headers = {
        ...(options.headers || {}),
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetchWithTimeout(url, {
        ...options,
        headers,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.message || res.statusText || "API lỗi");
        err.status = res.status;
        err.data = data;
        throw err;
      }
      if (method !== "GET") {
        for (const key of apiGetCache.keys()) apiGetCache.delete(key);
      }
      return data;
    } catch (error) {
      console.error("API ERROR:", error);
      throw error;
    }
  };

  return method === "GET" ? cachedGet(url, execute) : execute();
}

async function adminRequest(path, options = {}) {
  const url = `${BASE_API}/admin${path.startsWith("/") ? path : `/${path}`}`;
  const method = String(options.method || "GET").toUpperCase();
  const execute = async () => {
    const token = getStoredAdminJwt();
    const isFormData = options.body instanceof FormData;
    const headers = {
      ...(options.headers || {}),
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetchWithTimeout(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || res.statusText || "Admin API lỗi");
      err.status = res.status;
      err.data = data;
      throw err;
    }
    if (method !== "GET") {
      for (const key of apiGetCache.keys()) apiGetCache.delete(key);
    }
    return data;
  };

  return method === "GET" ? cachedGet(url, execute) : execute();
}

async function adminAuthRequest(path, options = {}) {
  const url = `${BASE_API}/admin-auth${path.startsWith("/") ? path : `/${path}`}`;
  const token = getStoredAdminJwt();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(options.headers || {}),
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetchWithTimeout(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || res.statusText || "Admin auth lỗi");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

const API = {
  USERS: {
    GET_ALL: () => request(`${BASE_API}/user/all`),
    GET_BY_ID: (id) => request(`${BASE_API}/user/${id}`),
    DELETE: (id) => request(`${BASE_API}/user/${id}`, { method: "DELETE" }),
    UPDATE: (id, data) =>
      request(`${BASE_API}/user/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
  },

  PROFILE: {
    ME: () => request(`${BASE_API}/profile/me`),
  },

  WASTE: {
    GET_ALL: () => request(`${BASE_API}/waste/categories`),
    GET_CATEGORIES: () => request(`${BASE_API}/waste/categories`),
    GET_ITEMS: () => request(`${BASE_API}/waste/categories`),
    GET_PRICES: () => request(`${BASE_API}/waste/prices`),
    UPDATE_PRICE: (id, data) =>
      adminRequest(`/waste-items/${id}/price`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    CREATE_ITEM: (data) =>
      request(`${BASE_API}/waste/items`, {
        method: "POST",
        body: data,
      }),

    UPDATE_CATEGORY: (id, data) =>
      request(`${BASE_API}/waste/categories/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    DELETE_CATEGORY: (id) =>
      request(`${BASE_API}/waste/categories/${id}`, {
        method: "DELETE",
      }),

    UPDATE_ITEM: (id, data) =>
      request(`${BASE_API}/waste/items/${id}`, {
        method: "PUT",
        body: data instanceof FormData ? data : JSON.stringify(data),
      }),

    DELETE_ITEM: (id) =>
      request(`${BASE_API}/waste/items/${id}`, {
        method: "DELETE",
      }),
  },

  ADMIN_AUTH: {
    REGISTER: (body) =>
      fetchWithTimeout(`${BASE_API}/admin-auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Đăng ký thất bại");
        return data;
      }),

    VERIFY_EMAIL: (body) =>
      fetchWithTimeout(`${BASE_API}/admin-auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Xác thực thất bại");
        return data;
      }),

    RESEND_OTP: (email) =>
      fetchWithTimeout(`${BASE_API}/admin-auth/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Gửi lại OTP thất bại");
        return data;
      }),

    async LOGIN(email, password) {
      const res = await fetchWithTimeout(`${BASE_API}/admin-auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Đăng nhập thất bại");
      }
      return data;
    },

    ME: getAdminMe,
    PATCH_ME: (body) =>
      adminAuthRequest("/me", { method: "PATCH", body: JSON.stringify(body) }),
    AVATAR: (formData) =>
      adminAuthRequest("/avatar", { method: "POST", body: formData }),
  },

  /** Cần đăng nhập admin (JWT lưu session) */
  ADMIN_COLLECTOR: {
    LIST: (params = "") =>
      adminRequest(`/collector-applications${params ? `?${params}` : ""}`),
    APPROVE: (id) =>
      adminRequest(`/collector-applications/${id}/approve`, { method: "POST" }),
    REJECT: (id, reason) =>
      adminRequest(`/collector-applications/${id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      }),
  },
  ADMIN_COLLECTOR_PAYMENTS: {
    LIST: (status = "ALL") =>
      adminRequest(`/collector-payments?status=${encodeURIComponent(status)}`),
    CONFIRM: (id, amountReceived) =>
      adminRequest(`/collector-payments/${id}/confirm`, {
        method: "POST",
        body: JSON.stringify({ amountReceived }),
      }),
    REJECT: (id, reason) =>
      adminRequest(`/collector-payments/${id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      }),
  },
  ADMIN_COLLECTOR_SUBSCRIPTIONS: {
    TRIALS: () => adminRequest("/collector-subscriptions/trials"),
  },
  ADMIN_REVOKE: {
    LIST_REQUESTS: (params = "") =>
      adminRequest(`/collector-revoke-requests${params ? `?${params}` : ""}`),
    GET_DETAIL: (id) => adminRequest(`/collector-revoke-requests/${id}`),
    APPROVE: (id) =>
      adminRequest(`/collector-revoke-requests/${id}/approve`, {
        method: "POST",
      }),
    REJECT: (id, adminNote) =>
      adminRequest(`/collector-revoke-requests/${id}/reject`, {
        method: "POST",
        body: JSON.stringify({ adminNote }),
      }),
    LIST_COLLECTORS: (params = "") =>
      adminRequest(`/collectors${params ? `?${params}` : ""}`),
    GET_COLLECTOR_SUBSCRIPTION: (userId) =>
      adminRequest(`/collectors/${encodeURIComponent(userId)}/subscription`),
    ADJUST_COLLECTOR_SUBSCRIPTION: (userId, body) =>
      adminRequest(`/collectors/${encodeURIComponent(userId)}/subscription`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    RATINGS: (userId) => adminRequest(`/collectors/${userId}/ratings`),
    DIRECT_REVOKE: (userId, reason, violations) =>
      adminRequest(`/collectors/${userId}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason, violations }),
      }),
  },
  ADMIN_RECEIPTS: {
    LIST: (params = "") =>
      adminRequest(`/collection-receipts${params ? `?${params}` : ""}`),
    GET: (id) => adminRequest(`/collection-receipts/${id}`),
  },
  ADMIN_DASHBOARD: {
    GET_STATS: () => adminRequest("/dashboard"),
  },
  ADMIN_COLLECTION_POSTS: {
    LIST: () => adminRequest("/collection-posts/all"),

    APPROVE: (id) =>
      adminRequest(`/collection-posts/${id}/approve`, {
        method: "PUT",
      }),

    REJECT: (id, reason = "") =>
      adminRequest(`/collection-posts/${id}/reject`, {
        method: "PUT",
        body: JSON.stringify({ reason }),
      }),

    DELETE: (id) =>
      adminRequest(`/collection-posts/${id}`, {
        method: "DELETE",
      }),
  },
  ADMIN_CHATS: {
    LIST: (params = "") => adminRequest(`/chats${params ? `?${params}` : ""}`),
    DETAIL: (id, cacheKey = Date.now()) =>
      adminRequest(`/chats/${encodeURIComponent(id)}?_=${cacheKey}`),
    MESSAGES: (id, params = "") =>
      adminRequest(
        `/chats/${encodeURIComponent(id)}/messages${params ? `?${params}` : ""}`,
      ),
  },
  SCRAP_MATERIALS: {
    CATEGORIES: () => adminRequest("/scrap-materials/categories"),
    LIST: (scope = "all") =>
      adminRequest(`/scrap-materials?scope=${encodeURIComponent(scope)}`),
    CREATE: (formData) =>
      adminRequest("/scrap-materials", { method: "POST", body: formData }),
    UPDATE: (id, formData) =>
      adminRequest(`/scrap-materials/${id}`, {
        method: "PUT",
        body: formData,
      }),
    DELETE: (id) =>
      adminRequest(`/scrap-materials/${id}`, { method: "DELETE" }),
  },
};

window.ecosortAdminLogout = clearStoredAdminSession;
window.ecosortAdminGetJwt = () => Boolean(getStoredAdminJwt());
window.ecosortAdminGetProfile = getStoredAdminProfile;
window.ecosortAdminSetProfile = setStoredAdminProfile;
window.ecosortAdminSaveSession = (token, email) =>
  setStoredAdminJwt(token, email);
window.ecosortAdminSetEmailHint = (email) => {
  try {
    if (email) sessionStorage.setItem(ADMIN_EMAIL_STORAGE, String(email));
  } catch {
    /* ignore */
  }
};
