import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { workspaces } from "../auth/workspace";
import { brandLabel } from "../brand";
import Shell from "../components/Shell";
export default function Settings() {
  const { user, logout } = useAuth();
  const [remember, setRemember] = useState(
    () => localStorage.getItem("vb_work_email") === user.email,
  );
  return (
    <Shell
      title="My profile & settings"
      subtitle="Employee access and preferences on this device"
    >
      <section className="q-box vb-settings">
        <h2>{brandLabel(user.name)}</h2>
        <dl>
          {[
            ["Work email", user.email],
            ["Employee account", user.id],
            ["Role", workspaces[user.role].title],
            ["Store", brandLabel(user.storeName) || "All stores"],
            ["Time zone", user.timezone],
          ].map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => {
              setRemember(e.target.checked);
              if (e.target.checked)
                localStorage.setItem("vb_work_email", user.email);
              else localStorage.removeItem("vb_work_email");
            }}
          />{" "}
          Remember my work email on this device
        </label>
        <p>
          Contact your administrator to update your role or store assignment.
        </p>
        <div className="q-actions">
          {user.role === "ADMIN" && (
            <Link to="/stores" className="q-btn">
              Manage stores
            </Link>
          )}
          <button className="q-action" onClick={logout}>
            Sign out
          </button>
        </div>
      </section>
    </Shell>
  );
}
