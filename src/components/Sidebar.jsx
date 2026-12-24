import { NavLink, Link } from "react-router-dom";
import {
  BarChart3,
  Boxes,
  Building2,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  Users,
  ChevronDown,
  Tag,
  CreditCard,
  Upload,
  Plus,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";

const admin = [
  ["Dashboard", "/dashboard", LayoutDashboard],
  ["Orders", "/sales", ShoppingCart],
  ["Products", "/products", Package],
  ["Inventory", "/inventory", Boxes],
  ["Stores", "/stores", Store],
  ["Users & Roles", "/employees", Users],
  ["Promotions", "/promotions", Tag],
  ["Payments", "/payments", CreditCard],
  ["Reports & Analytics", "/reports", BarChart3],
  ["System Settings", "/settings", Settings],
];

const manager = [
  ["Overview", "/dashboard", LayoutDashboard],
  ["Sales history", "/sales", Receipt],
  ["Inventory", "/inventory", Boxes],
  ["Store reports", "/reports", BarChart3],
];

const cashier = [
  ["Overview", "/dashboard", LayoutDashboard],
  ["New sale", "/pos", ShoppingCart],
  ["Sales history", "/sales", Receipt],
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth();

  const adminRole = user?.role === "ADMIN";
  const managerRole = user?.role === "STORE_MANAGER";

  const nav = adminRole ? admin : managerRole ? manager : cashier;

  const heading = adminRole
    ? "SUPER ADMIN"
    : managerRole
      ? "STORE MANAGER"
      : "CASHIER WORKSPACE";

  return (
    <aside
      className={`sidebar ${adminRole ? "admin-sidebar" : ""} ${
        mobileOpen ? "open" : ""
      }`}
    >
      <div className="brand">
        <div className="brand-mark">
          <ShoppingCart size={22} />
        </div>

        <div>
          <b>
            Quick<span>Mart</span>
          </b>
          <small>Grocery Ordering & Delivery</small>
        </div>
      </div>

      <div className="store-chip">
        <Building2 size={16} />
        <span>
          {adminRole
            ? "Central operations"
            : user?.storeName || "Assigned store"}
        </span>
      </div>

      <div className="nav-label">{heading}</div>

      <nav>
        {nav.map(([label, to, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/dashboard"}
            onClick={onClose}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            <Icon size={19} />

            <span>{label}</span>

            {adminRole &&
              [
                "Products",
                "Inventory",
                "Users & Roles",
                "Reports & Analytics",
                "System Settings",
              ].includes(label) && (
                <ChevronDown className="nav-chevron" size={15} />
              )}
          </NavLink>
        ))}
      </nav>

      {adminRole && (
        <div className="sidebar-quick-actions">
          <h3>Order Actions</h3>

          <Link to="/products" onClick={onClose}>
            <Plus size={17} />
            Add Product
          </Link>

          <Link to="/products/bulk-upload" onClick={onClose}>
            <Upload size={17} />
            Bulk Upload (CSV/Excel)
          </Link>

          <Link to="/stores?create=1" onClick={onClose}>
            <Plus size={17} />
            Add Store
          </Link>

          <Link to="/employees?create=1" onClick={onClose}>
            <UserPlus size={17} />
            Add User / Employee
          </Link>
        </div>
      )}

      <div className="sidebar-bottom">
        <div className="profile-mini">
          <div className="avatar">
            {(user?.name || "Q").slice(0, 1).toUpperCase()}
          </div>

          <div>
            <b>{user?.name || "Employee"}</b>
            <small>{user?.role?.replaceAll("_", " ")}</small>
          </div>
        </div>

        <button className="nav-link logout" onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
