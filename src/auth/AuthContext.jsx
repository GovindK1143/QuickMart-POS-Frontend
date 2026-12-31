import { useMemo, useState } from "react";
import client, { authApi, posApi } from "../api/client";
import { AuthContext } from "./useAuth";
const read = () => {
  try {
    const user = JSON.parse(
      sessionStorage.getItem("qm_employee_user") || "null",
    );
    return sessionStorage.getItem("qm_employee_access_token") && user?.id
      ? user
      : null;
  } catch {
    return null;
  }
};
export function AuthProvider({ children }) {
  const [user, setUser] = useState(read);
  const [busy, setBusy] = useState(false);
  const login = async (email, password) => {
    setBusy(true);
    try {
      const response = await authApi.login({ email, password });
      const data = response.data || response;
      const access = data.accessToken || data.token;
      const refresh = data.refreshToken;
      const profile = data.employee || data.user || data;
      if (!access)
        throw new Error(
          "Employee Auth response did not contain an access token.",
        );
      const role = String(profile.role || "").toUpperCase();
      if (!["ADMIN", "STORE_MANAGER", "STORE_EMPLOYEE"].includes(role))
        throw new Error(
          "This employee role is not authorized for the POS workspace.",
        );
      const next = {
        id: profile.employeeAccountId || profile.id || profile.accountId,
        email: profile.email || email,
        name: profile.name || profile.fullName || profile.employeeName || email,
        role,
        storeId: null,
        storeCode: null,
        storeName: null,
        designation: null,
        timezone: "Asia/Kolkata",
      };
      sessionStorage.setItem("qm_employee_access_token", access);
      if (refresh) sessionStorage.setItem("qm_employee_refresh_token", refresh);
      else sessionStorage.removeItem("qm_employee_refresh_token");
      if (role !== "ADMIN") {
        try {
          const context = await posApi.context();
          if (
            context?.employeeAccountId !== next.id ||
            context?.role !== role ||
            !context?.storeId
          )
            throw new Error("POS context did not return an assigned store.");
          Object.assign(next, {
            storeId: context.storeId,
            storeCode: context.storeCode,
            storeName: context.storeName,
            designation: context.designation,
            timezone: context.timezone || "Asia/Kolkata",
          });
        } catch (error) {
          [
            "qm_employee_access_token",
            "qm_employee_refresh_token",
            "qm_employee_user",
          ].forEach((k) => sessionStorage.removeItem(k));
          const detail = error.response?.data?.message || error.message;
          throw new Error(
            `Employee login succeeded, but store assignment could not be verified: ${detail}`,
            { cause: error },
          );
        }
      }
      sessionStorage.setItem("qm_employee_user", JSON.stringify(next));
      setUser(next);
      return next;
    } finally {
      setBusy(false);
    }
  };
  const logout = async () => {
    const refreshToken = sessionStorage.getItem("qm_employee_refresh_token");
    try {
      if (refreshToken)
        await client.post(
          `${import.meta.env.VITE_EMPLOYEE_AUTH_BASE_PATH || "/employee-auth"}/logout`,
          { refreshToken },
        );
    } catch {
      /* Local logout must still complete. */
    }
    [
      "qm_employee_access_token",
      "qm_employee_refresh_token",
      "qm_employee_user",
    ].forEach((k) => sessionStorage.removeItem(k));
    setUser(null);
  };
  const value = useMemo(() => ({ user, busy, login, logout }), [user, busy]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
