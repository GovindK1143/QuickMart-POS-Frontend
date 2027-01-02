import BrandLogo from "../components/BrandLogo";
import { useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import {
  Crown,
  Store,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { workspaces } from "../auth/workspace";

export default function Login() {
  const { user, login, busy } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(
    () => localStorage.getItem("vb_work_email") || "",
  );
  const [remember, setRemember] = useState(Boolean(email));
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    try {
      const employee = await login(email.trim(), password);
      const role = String(employee?.role || "").toUpperCase();

      if (!["ADMIN", "STORE_MANAGER", "STORE_EMPLOYEE"].includes(role)) {
        throw new Error(
          "Your employee role is not permitted to access this workspace.",
        );
      }

      // Existing dashboard routing handles role-based workspace selection.
      if (remember) localStorage.setItem("vb_work_email", email.trim());
      else localStorage.removeItem("vb_work_email");
      navigate(workspaces[role].path, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to sign in. Please try again.",
      );
    }
  }

  return (
    <main className="vb-staff-login">
      <aside aria-hidden="true" className="vb-staff-photo">
        <div>
          <img src="/employee.webp" alt="" fetchPriority="high" />
        </div>
      </aside>
      <section>
        <div className="vb-staff-wrap">
          <div className="vb-staff-logo">
            <Link to="/portal" aria-label="VillageBasket employee portal">
              <BrandLogo />
            </Link>
          </div>
          <h1>Employee Login</h1>
          <p>Access your dashboard</p>
          <form onSubmit={submit}>
            <label>
              <Mail />
              <input
                type="email"
                autoComplete="username"
                placeholder="Work email"
                aria-label="Work email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              <LockKeyhole />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Password"
                aria-label="Password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <Eye /> : <EyeOff />}
              </button>
            </label>
            <div className="vb-staff-remember">
              <input
                type="checkbox"
                id="remember"
                checked={remember}
                onChange={() => setRemember(!remember)}
              />
              <label htmlFor="remember">Remember my email</label>
            </div>
            {error && <div role="alert">{error}</div>}
            <button type="submit" disabled={busy}>
              {busy ? "Signing in…" : "Login"}
              <ArrowRight />
            </button>
          </form>
          <details>
            <summary>
              Need help? <b>Contact Admin</b>
            </summary>
            <p>
              Ask your store manager or VillageBasket administrator to verify
              your assigned email, store and account status or reset your
              password.
            </p>
          </details>
          <div className="vb-roles" aria-label="Supported roles">
            <span>
              <Crown />
              Super Admin
            </span>
            <span>
              <Store />
              Store Manager
            </span>
            <span>
              <UserRound />
              Store Employee
            </span>
          </div>
        </div>
        <svg viewBox="0 0 110 92" aria-hidden="true">
          <path
            fill="#16A34A"
            d="M53 88Q26 46 49 9Q83 30 53 88M53 89Q58 45 109 44Q95 85 53 89M47 87Q6 86 2 48Q37 51 47 87"
          />
        </svg>
      </section>
    </main>
  );
}
