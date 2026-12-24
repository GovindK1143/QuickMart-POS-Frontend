import { useState } from "react";
import { Menu, Search, Bell, ChevronDown, CircleHelp } from "lucide-react";

import Sidebar from "./Sidebar";
import { useAuth } from "../auth/AuthContext";

export default function Shell({ title, subtitle, children }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  const admin = user?.role === "ADMIN";

  return (
    <div className={`app-shell ${admin ? "admin-app-shell" : ""}`}>
      <Sidebar mobileOpen={open} onClose={() => setOpen(false)} />

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <main className="main-area">
        <header className={`topbar ${admin ? "admin-topbar" : ""}`}>
          <button
            className="icon-btn mobile-menu"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>

          {admin ? (
            <>
              <div className="admin-top-brand">
                <strong>
                  Quick<span>Mart</span>
                </strong>

                <i />

                <b>Admin Dashboard (Platform Level)</b>
              </div>

              <div className="top-actions admin-top-actions">
                <div className="search-top admin-search">
                  <Search size={17} />

                  <input placeholder="Search orders, users, products, stores..." />
                </div>

                <button
                  className="icon-btn admin-notification"
                  aria-label="Notifications"
                >
                  <Bell size={21} />
                  <em>12</em>
                </button>

                <button className="icon-btn admin-help" aria-label="Help">
                  <CircleHelp size={22} />
                </button>

                <div className="top-user admin-top-user">
                  <div className="admin-user-icon">
                    {(user?.name || "Q")[0].toUpperCase()}
                  </div>

                  <span>
                    <b>{user?.name || "QuickMart Admin"}</b>
                    <small>Super Admin</small>
                  </span>

                  <ChevronDown size={16} />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="crumb">
                <span>QuickMart</span>
                <b>/</b>
                <strong>{title}</strong>
              </div>

              <div className="top-actions">
                <div className="search-top">
                  <Search size={16} />
                  <input placeholder="Search workspace" />
                </div>

                <button className="icon-btn notification">
                  <Bell size={18} />
                  <i />
                </button>

                <div className="top-user">
                  <div className="avatar small">
                    {(user?.name || "Q")[0].toUpperCase()}
                  </div>

                  <span>{user?.name || "Employee"}</span>

                  <ChevronDown size={15} />
                </div>
              </div>
            </>
          )}
        </header>

        <section className="page-content">
          {!admin && (
            <div className="page-heading">
              <div>
                <h1>{title}</h1>
                <p>{subtitle}</p>
              </div>

              <div className="live-pill">
                <i />
                Workspace online
              </div>
            </div>
          )}

          {children}
        </section>
      </main>
    </div>
  );
}
