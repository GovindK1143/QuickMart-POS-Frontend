import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { useAuth } from "./auth/useAuth";
import { workspaces } from "./auth/workspace";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Pos from "./pages/Pos";
import Stores from "./pages/Stores";
import Employees from "./pages/Employees";
import Catalog from "./pages/Catalog";
import Shell from "./components/Shell";

function RoutesView() {
  const { user } = useAuth();
  const workspace = workspaces[user?.role];
  if (!workspace)
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate replace to="/login" />} />
      </Routes>
    );
  const admin = user.role === "ADMIN",
    cashier = user.role === "STORE_EMPLOYEE";
  const pages = [
    "sales",
    "reports",
    ...(cashier ? ["drawer"] : ["inventory", "team", "payments"]),
    ...(admin ? ["customers"] : []),
  ];
  return (
    <Routes>
      <Route
        path={workspace.path}
        element={<Dashboard page="overview" key={user.id} />}
      />
      {pages.map((page) => (
        <Route
          key={page}
          path={"/" + page}
          element={<Dashboard key={user.id + page} page={page} />}
        />
      ))}
      {cashier && <Route path="/pos" element={<Pos key={user.id} />} />}
      {admin && (
        <>
          <Route path="/stores" element={<Stores />} />
          <Route path="/employees" element={<Employees />} />
          <Route
            path="/products"
            element={
              <Shell title="Product catalogue">
                <Catalog />
              </Shell>
            }
          />
          <Route
            path="/products/bulk-upload"
            element={<Navigate to="/products" replace />}
          />
        </>
      )}
      <Route path="*" element={<Navigate to={workspace.path} replace />} />
    </Routes>
  );
}
export default function App() {
  return (
    <AuthProvider>
      <RoutesView />
    </AuthProvider>
  );
}
