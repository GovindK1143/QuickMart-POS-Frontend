import axios from "axios";
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080",
  headers: { "Content-Type": "application/json" },
});
client.interceptors.request.use((c) => {
  const t = sessionStorage.getItem("qm_employee_access_token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
client.interceptors.response.use(
  (r) => r,
  (e) => {
    if (
      e.response?.status === 401 &&
      e.config?.headers?.Authorization ===
        "Bearer " + sessionStorage.getItem("qm_employee_access_token")
    ) {
      sessionStorage.removeItem("qm_employee_access_token");
      sessionStorage.removeItem("qm_employee_refresh_token");
      sessionStorage.removeItem("qm_employee_user");
      if (window.location.pathname !== "/login")
        window.location.replace("/login");
    }
    return Promise.reject(e);
  },
);
export const authApi = {
  login: async (credentials) => {
    const { data } = await client.post(
      `${import.meta.env.VITE_EMPLOYEE_AUTH_BASE_PATH || "/employee-auth"}/login`,
      credentials,
    );
    return data;
  },
  refresh: async (refreshToken) => {
    const { data } = await client.post(
      `${import.meta.env.VITE_EMPLOYEE_AUTH_BASE_PATH || "/employee-auth"}/refresh`,
      { refreshToken },
    );
    return data;
  },
};
export const storeApi = {
  list: async () => (await client.get("/stores")).data,
  get: async (id) => (await client.get(`/stores/${id}`)).data,
  create: async (payload) => (await client.post("/stores", payload)).data,
  update: async (id, payload) =>
    (await client.put(`/stores/${id}`, payload)).data,
  updateStatus: async (id, status) =>
    (await client.patch(`/stores/${id}/status`, { status })).data,
  listEmployees: async () => (await client.get("/stores/employees")).data,
  listStoreEmployees: async (storeId) =>
    (await client.get(`/stores/${storeId}/employees`)).data,
  createEmployee: async (storeId, payload) =>
    (await client.post(`/stores/${storeId}/employees`, payload)).data,
  updateEmployee: async (id, payload) =>
    (await client.put(`/stores/employees/${id}`, payload)).data,
  updateEmployeeStatus: async (id, status) =>
    (
      await client.patch(`/stores/employees/${id}/status`, {
        employmentStatus: status,
      })
    ).data,
};
export const posApi = {
  context: async () => (await client.get("/pos/context")).data,
  lookup: async (storeId, code) =>
    (
      await client.get("/pos/products/stock/lookup", {
        params: { storeId, code },
      })
    ).data,
  createSale: async (storeId) =>
    (await client.post("/pos/sales", { storeId })).data,
  getSale: async (id) => (await client.get(`/pos/sales/${id}`)).data,
  addItem: async (id, payload) =>
    (await client.post(`/pos/sales/${id}/items`, payload)).data,
  updateItem: async (id, itemId, payload) =>
    (await client.put(`/pos/sales/${id}/items/${itemId}`, payload)).data,
  removeItem: async (id, itemId) =>
    (await client.delete(`/pos/sales/${id}/items/${itemId}`)).data,
  checkout: async (id, payload) =>
    (await client.post(`/pos/sales/${id}/checkout`, payload)).data,
  receipt: async (id) => (await client.get(`/pos/sales/${id}/receipt`)).data,
};
export default client;
