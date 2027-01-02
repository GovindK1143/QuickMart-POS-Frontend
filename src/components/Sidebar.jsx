import { brandLabel } from "../brand";
import BrandLogo from "./BrandLogo";
import { NavLink, Link } from "react-router-dom";
import {
  Boxes,
  Building2,
  LayoutDashboard,
  Receipt,
  LogOut,
  Package,
  Users,
  Store,
  Wallet,
  ChartNoAxesCombined,
  ContactRound,
  UserRoundCog,
  CreditCard,
  Plus,
  X,
  Settings,
} from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { workspaces } from "../auth/workspace";
export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth(),
    workspace = workspaces[user.role],
    admin = user.role === "ADMIN",
    cashier = user.role === "STORE_EMPLOYEE";
  const nav = [
    [
      "Workspace",
      [
        [workspace.path, "Dashboard", LayoutDashboard],
        ["/sales", cashier ? "My bills" : "Sales & orders", Receipt],
        ...(cashier
          ? [["/drawer", "Cash drawer", Wallet]]
          : [
              ["/payments", "Payments", CreditCard],
              ["/team", admin ? "Team performance" : "Store staff", Users],
              ["/inventory", "Inventory", Boxes],
            ]),
        ...(!admin ? [["/products", "Products & stock", Package]] : []),
        ["/reports", "Reports & analytics", ChartNoAxesCombined],
      ],
    ],
    ...(admin
      ? [
          [
            "Management",
            [
              ["/stores", "Stores", Building2],
              ["/employees", "Users & roles", UserRoundCog],
              ["/customers", "Customers", ContactRound],
              ["/products", "Products", Package],
            ],
          ],
        ]
      : []),
  ];
  return (
    <aside className={"q-side " + (mobileOpen ? "isOpen" : "")}>
      <div className="q-brand">
        <Link to={workspace.path} onClick={onClose}>
          <BrandLogo />
        </Link>
        <button
          className="q-menu"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X />
        </button>
      </div>
      <div className="q-location">
        <Store size={18} />
        <div>
          <b>{admin ? "All stores" : brandLabel(user.storeName)}</b>
          <small>{workspace.title}</small>
        </div>
      </div>
      {cashier && (
        <Link className="q-cta" to="/pos" onClick={onClose}>
          <Plus size={18} />
          POS Sale
        </Link>
      )}
      <nav>
        {nav.map(([label, items]) => (
          <div key={label}>
            <small>{label}</small>
            {items.map(([path, name, Icon]) => (
              <NavLink key={path} to={path} onClick={onClose}>
                <Icon size={18} />
                {name}
              </NavLink>
            ))}
          </div>
        ))}
        <NavLink to="/settings" onClick={onClose}>
          <Settings size={18} />
          {cashier ? "My profile" : admin ? "Settings" : "Store settings"}
        </NavLink>
      </nav>
      <div className="q-bottom">
        <button onClick={logout}>
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
