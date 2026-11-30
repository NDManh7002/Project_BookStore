const API_BASE = "http://localhost:8080/api";

function getToken() {
  const session = JSON.parse(localStorage.getItem("bookstore_user") || "null");
  return session ? session.token : null;
}

async function apiFetch(endpoint, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const errorMessage = (data && (data.error || data.message)) || `Lỗi HTTP ${response.status}`;
    throw new Error(errorMessage);
  }
  return data;
}

const API = {
  // Auth
  login: (email, password) =>
    apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (fullname, email, password) =>
    apiFetch("/auth/register", { method: "POST", body: JSON.stringify({ fullname, email, password }) }),
  logout: () => apiFetch("/auth/logout", { method: "POST" }),

  // Categories & Books
  getCategories: () => apiFetch("/categories"),
  getBooks: () => apiFetch("/books"),
  getBooksByCategory: (categoryId) => apiFetch(`/categories/${categoryId}/books`),
  searchBooks: (keyword) => apiFetch(`/books/search?keyword=${encodeURIComponent(keyword)}`),

  // Customer Orders & Digital Library
  checkout: (payload) =>
    apiFetch("/orders/checkout", { method: "POST", body: JSON.stringify(payload) }),
  getCustomerOrders: (customerId) => apiFetch(`/orders/customer/${customerId}`),
  getOrderDetails: (orderId) => apiFetch(`/orders/${orderId}/details`),
  cancelOrder: (orderId) => apiFetch(`/orders/${orderId}/cancel`, { method: "POST" }),
  getLibrary: (customerId) => apiFetch(`/orders/library/${customerId}`),
  readEbook: (customerId, bookId) => apiFetch(`/orders/library/${customerId}/read/${bookId}`),

  // Admin & Staff
  getStats: () => apiFetch("/admin/stats"),
  createCategory: (name) =>
    apiFetch("/admin/categories", { method: "POST", body: JSON.stringify({ name }) }),
  createPhysicalBook: (book) =>
    apiFetch("/admin/books/physical", { method: "POST", body: JSON.stringify(book) }),
  createEBook: (book) =>
    apiFetch("/admin/books/ebook", { method: "POST", body: JSON.stringify(book) }),
  updatePhysicalBook: (bookId, book) =>
    apiFetch(`/admin/books/physical/${bookId}`, { method: "PUT", body: JSON.stringify(book) }),
  updateEBook: (bookId, book) =>
    apiFetch(`/admin/books/ebook/${bookId}`, { method: "PUT", body: JSON.stringify(book) }),
  deleteBook: (bookId) => apiFetch(`/admin/books/${bookId}`, { method: "DELETE" }),
  updateStock: (bookId, stockQuantity) =>
    apiFetch(`/admin/books/${bookId}/stock?stockQuantity=${stockQuantity}`, { method: "PATCH" }),
  getShipments: (status = "") =>
    apiFetch(`/admin/shipments${status ? `?status=${status}` : ""}`),
  updateShipmentStatus: (shipmentId, status) =>
    apiFetch(`/admin/shipments/${shipmentId}/status?status=${status}`, { method: "PUT" }),
};