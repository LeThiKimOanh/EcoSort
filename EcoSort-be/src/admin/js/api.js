const BASE_API = "http://localhost:5000/api";

async function request(url, options = {}) {
  try {
    const isFormData = options.body instanceof FormData;
    const init = {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
      },
    };

    const res = await fetch(url, init);
    const data = await res.json();
    return data;
  } catch (error) {
    console.error("API ERROR:", error);
    throw error;
  }
}

const API = {
  USERS: {
    GET_ALL: () => request(`${BASE_API}/profile/all`),
    DELETE: (id) => request(`${BASE_API}/profile/${id}`, { method: "DELETE" }),
    UPDATE: (id, data) =>
      request(`${BASE_API}/profile/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
  },
  WASTE: {
    GET_ALL: () => request(`${BASE_API}/waste/categories`),
    GET_CATEGORIES: () => request(`${BASE_API}/waste/categories`),
    GET_ITEMS: () => request(`${BASE_API}/waste/categories`),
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
      request(`${BASE_API}/waste/categories/${id}`, { method: "DELETE" }),
    UPDATE_ITEM: (id, data) =>
      request(`${BASE_API}/waste/items/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    DELETE_ITEM: (id) =>
      request(`${BASE_API}/waste/items/${id}`, { method: "DELETE" }),
  },
};
