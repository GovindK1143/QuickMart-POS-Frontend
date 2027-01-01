import BrandLogo from "./BrandLogo";
import { brandLabel } from "../brand";
import { useState } from "react";
import { Menu, ChevronRight, ShieldCheck } from "lucide-react";
import Sidebar from "./Sidebar";
import { useAuth } from "../auth/useAuth";
import { workspaces } from "../auth/workspace";
export default function Shell({ title, subtitle, children }) {
  const [open, setOpen] = useState(false),
    { user } = useAuth();
  return (
    <div className="q-shell">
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
            className="q-menu"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <div className="vb-mobile-brand">
            <BrandLogo />
          </div>
          <span className="q-crumb">
            VillageBasket.
            <ChevronRight size={14} />
          </span>
          <strong>{title}</strong>
          <div className="q-profile">
            <ShieldCheck size={17} />
            <div>
              <b>{brandLabel(user.name)}</b>
              <small>{workspaces[user.role].title}</small>
            </div>
            <i>{brandLabel(user.name)?.[0]?.toUpperCase()}</i>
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
