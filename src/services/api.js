const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error("Не удалось подключиться к серверу. Проверьте, что он запущен.");
  }

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      (data && (data.error || data.message)) ||
      `Ошибка сервера (${response.status})`;

    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function login(loginValue) {
  return request("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login: loginValue }),
  });
}

export function getCategories() {
  return request("/categories");
}

export function getProducts({ search = "", categoryId = "", sort = "" } = {}) {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.set("search", search.trim());
  }
  if (categoryId && categoryId !== "all") {
    params.set("categoryId", categoryId);
  }
  if (sort) {
    params.set("sort", sort);
  }

  const query = params.toString();
  return request(`/products${query ? `?${query}` : ""}`);
}

export function getProduct(id) {
  return request(`/products/${id}`);
}

export function getOrders(userId) {
  return request("/orders", {
    headers: { "x-user-id": String(userId) },
  });
}

export function createOrder(userId, productId, quantity) {
  return request("/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": String(userId),
    },
    body: JSON.stringify({ productId, quantity }),
  });
}

export function updateOrderStatus(userId, orderId, status) {
  return request(`/orders/${orderId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": String(userId),
    },
    body: JSON.stringify({ status }),
  });
}

export function deleteOrder(userId, orderId) {
  return request(`/orders/${orderId}`, {
    method: "DELETE",
    headers: { "x-user-id": String(userId) },
  });
}