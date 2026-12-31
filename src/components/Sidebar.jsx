import { NavLink, Link } from "react-router-dom";
import {
  ShoppingCart,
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
        [workspace.path, "Overview", LayoutDashboard],
        ["/sales", cashier ? "Sales history" : "Sales & orders", Receipt],
        ...(cashier
          ? [["/drawer", "Cash drawer", Wallet]]
          : [
              ["/payments", "Payments", CreditCard],
              ["/team", "Team performance", Users],
              ["/inventory", "Inventory", Boxes],
            ]),
        ["/reports", "Reports", ChartNoAxesCombined],
      ],
    ],
    ...(admin
      ? [
          [
            "Management",
            [
              ["/stores", "Stores", Building2],
              ["/employees", "Employees", UserRoundCog],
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
          <i>
            <ShoppingCart size={23} />
          </i>
          Quick<span>Mart</span>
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
          <b>{admin ? "All stores" : user.storeName}</b>
          <small>{workspace.title}</small>
        </div>
      </div>
      {cashier && (
        <Link className="q-cta" to="/pos" onClick={onClose}>
          <Plus size={18} />
          New sale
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
