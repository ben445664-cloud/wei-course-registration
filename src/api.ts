/**
 * API Client - replaces tRPC with direct fetch calls to Netlify Functions
 */

const API_BASE = "/api";

async function apiCall<T = any>(action: string, data?: any): Promise<T> {
  const adminPw = sessionStorage.getItem("admin_password") || "";
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(adminPw ? { "x-admin-password": adminPw } : {}),
    },
    body: JSON.stringify({ action, ...data }),
  });

  const json = await res.json();
  if (json.error) {
    throw new Error(json.message || "API Error");
  }
  return json;
}

// ── Public API ──

export const api = {
  // Auth
  verifyPassword: (password: string) =>
    apiCall("verify-password", { password }),

  // Seats
  getSeats: () => apiCall<{ remaining: number }>("get-seats"),
  updateSeats: (seats: number) => apiCall("update-seats", { seats }),

  // Sessions
  getActiveSessions: () => apiCall<any[]>("get-active-sessions"),
  getAllSessions: () => apiCall<any[]>("get-all-sessions"),
  createSession: (data: any) => apiCall("create-session", data),
  updateSession: (data: any) => apiCall("update-session", data),
  deleteSession: (id: number) => apiCall("delete-session", { id }),
  getSessionStats: () => apiCall<any[]>("get-session-stats"),

  // Orders
  createCreditCardOrder: (data: any) => apiCall("create-credit-card-order", data),
  createATMOrder: (data: any) => apiCall("create-atm-order", data),
  createBankTransferOrder: (data: any) => apiCall("create-bank-transfer-order", data),
  listOrders: () => apiCall<any[]>("list-orders"),
  deleteOrder: (id: number) => apiCall("delete-order", { id }),
  markPaid: (id: number) => apiCall("mark-paid", { id }),
  changeSession: (orderId: number, newSessionId: number) =>
    apiCall("change-session", { orderId, newSessionId }),
  getOrderStatus: (orderNo: string, emailSuffix?: string) =>
    apiCall("get-order-status", { orderNo, emailSuffix }),
};
