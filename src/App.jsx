import { Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider } from "./auth/AuthContext";
import { useAuth } from "./auth/useAuth";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Pos from "./pages/Pos";
import Placeholder from "./pages/Placeholder";
import Stores from "./pages/Stores";
import Employees from "./pages/Employees";

function Guard({ children, roles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function Home() {
  const { user } = useAuth();

  return user ? (
    <Navigate to="/dashboard" replace />
  ) : (
    <Navigate to="/login" replace />
  );
}

function RoutesView() {
  const { user } = useAuth();
  const admin = user?.role === "ADMIN";

  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/login" element={<Login />} />

      <Route
        path="/dashboard"
        element={
          <Guard>
            <Dashboard />
          </Guard>
        }
      />

      <Route
        path="/pos"
        element={
          <Guard roles={["STORE_EMPLOYEE"]}>
            <Pos key={user?.storeId} />
          </Guard>
        }
      />

      <Route
        path="/stores"
        element={
          <Guard roles={["ADMIN"]}>
            <Stores />
          </Guard>
        }
      />

      <Route
        path="/products"
        element={
          <Guard roles={["ADMIN"]}>
            <Placeholder
              title="Products"
              description="Add and manage QuickMart products."
            />
          </Guard>
        }
      />

      <Route
        path="/products/bulk-upload"
        element={
          <Guard roles={["ADMIN"]}>
            <Placeholder
              title="Bulk product upload"
              description="Upload product catalog using CSV or Excel."
            />
          </Guard>
        }
      />

      <Route
        path="/promotions"
        element={
          <Guard roles={["ADMIN"]}>
            <Placeholder
              title="Promotions"
              description="Manage platform promotions and offers."
            />
          </Guard>
        }
      />

      <Route
        path="/payments"
        element={
          <Guard roles={["ADMIN"]}>
            <Placeholder
              title="Payments"
              description="Platform payment activity and reconciliation."
            />
          </Guard>
        }
      />

      <Route
        path="/approvals"
        element={
          <Guard roles={["ADMIN"]}>
            <Placeholder
              title="Product approvals"
              description="Super Admin product approval queue."
            />
          </Guard>
        }
      />

      <Route
        path="/activity"
        element={
          <Guard roles={["ADMIN"]}>
            <Placeholder
              title="Activity log"
              description="Review important administrative actions."
            />
          </Guard>
        }
      />

      <Route
        path="/settings"
        element={
          <Guard roles={["ADMIN"]}>
            <Placeholder
              title="Settings"
              description="Central workspace settings."
            />
          </Guard>
        }
      />

      <Route
        path="/employees"
        element={
          <Guard roles={["ADMIN"]}>
            <Employees />
          </Guard>
        }
      />

      <Route
        path="/inventory"
        element={
          <Guard>
            <Placeholder
              title="Inventory"
              description="Store inventory and stock availability."
            />
          </Guard>
        }
      />

      <Route
        path="/sales"
        element={
          <Guard>
            <Placeholder
              title="Sales history"
              description="Completed POS transactions and receipts."
            />
          </Guard>
        }
      />

      <Route
        path="/reports"
        element={
          <Guard>
            <Placeholder
              title={admin ? "Network reports" : "Store reports"}
              description="Sales and operational reporting."
            />
          </Guard>
        }
      />

      <Route path="*" element={<Home />} />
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
