import BrandLogo from "./BrandLogo";
import { brandLabel } from "../brand";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, Bell, ChevronDown } from "lucide-react";
import Sidebar from "./Sidebar";
import { useAuth } from "../auth/useAuth";
import { workspaces } from "../auth/workspace";
import { low } from "../dashboard/format";

export default function Shell({
  title,
  subtitle,
  children,
  data,
  wide = false,
}) {
  const [open, setOpen] = useState(false),
    [compact, setCompact] = useState(wide),
    [alerts, setAlerts] = useState(false);
  const { user } = useAuth();
  const role =
    user.role === "STORE_EMPLOYEE"
      ? "Store Employee"
      : workspaces[user.role].title;
  const count = data?.stock?.filter(low).length || 0,
    pending = data?.sales?.pendingCount || 0;
  function toggle() {
    if (window.matchMedia("(max-width:1000px)").matches) setOpen(!open);
    else setCompact(!compact);
  }
  return (
    <div
      className={"q-shell" + (compact ? " vb-wide" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          setAlerts(false);
        }
      }}
    >
      <Sidebar mobileOpen={open} onClose={() => setOpen(false)} />
      {open && (
        <button
          className="q-mask"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}
      <main className="q-main">
        <header className="q-top">
          <button
            className="vb-toggle"
            aria-label="Toggle navigation"
            onClick={toggle}
          >
            <Menu />
          </button>
          <Link to={workspaces[user.role].path} className="vb-mobile-brand">
            <BrandLogo />
          </Link>
          <strong>
            {wide ? "POS Sale" : role + " Portal"}
            {user.storeName && <small>{brandLabel(user.storeName)}</small>}
          </strong>
          <div className="vb-head-right">
            {data && (
              <div className="vb-notices">
                <button
                  aria-label="Notifications"
                  aria-expanded={alerts}
                  onClick={() => setAlerts(!alerts)}
                >
                  <Bell size={21} />
                  {count + pending > 0 && <b>{count + pending}</b>}
                </button>
                {alerts && (
                  <aside>
                    <strong>Report alerts</strong>
                    {count > 0 && (
                      <Link to="/inventory" onClick={() => setAlerts(false)}>
                        {count} stock alerts
                      </Link>
                    )}
                    {pending > 0 && (
                      <Link to="/sales" onClick={() => setAlerts(false)}>
                        {pending} paid orders awaiting completion
                      </Link>
                    )}
                    {!count && !pending && <p>No alerts in this selection.</p>}
                  </aside>
                )}
              </div>
            )}
            <Link
              className="q-profile"
              to="/settings"
              aria-label="My profile and settings"
            >
              <i>{brandLabel(user.name)?.[0]?.toUpperCase()}</i>
              <div>
                <b>{brandLabel(user.name)}</b>
                <small>{role}</small>
              </div>
              <ChevronDown size={16} />
            </Link>
          </div>
        </header>
        <div className="q-page">
          {subtitle && (
            <div className="q-title">
              <div>
                <h1>{title}</h1>
                <p>{subtitle}</p>
              </div>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
