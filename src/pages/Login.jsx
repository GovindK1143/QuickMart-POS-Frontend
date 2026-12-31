import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Truck,
  Store,
  Tag,
  Leaf,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import {workspaces} from "../auth/workspace";

export default function Login() {
  const { user, login, busy } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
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
    <main className="qm-auth-page">
      <div className="qm-auth-layout">
        {/* LEFT: SUPERMARKET PROMOTIONAL SECTION */}
        <section className="qm-auth-promo">
          <div className="qm-auth-brand">
            <div className="qm-auth-brand-icon">
              <ShoppingCart size={53} strokeWidth={2.5} />
            </div>

            <div>
              <div className="qm-auth-brand-name">
                Quick<span>Mart</span>
              </div>
              <small>Everything You Need, Just a QuickMart Away!</small>
            </div>
          </div>

          <div className="qm-auth-promo-copy">
            <span className="qm-auth-eyebrow">EMPLOYEE OPERATIONS</span>

            <h1>
              Your Neighborhood
              <br />
              Supermarket
              <br />
              <span>Now Online!</span>
            </h1>

            <div className="qm-auth-pink-underline" />

            <div className="qm-auth-features">
              <div className="qm-auth-feature">
                <span>
                  <Truck />
                </span>
                <div>
                  <b>Connected Operations</b>
                  <small>One platform for every store</small>
                </div>
              </div>

              <div className="qm-auth-feature">
                <span>
                  <Store />
                </span>
                <div>
                  <b>In-Store Shopping (POS)</b>
                  <small>Quick billing &amp; GST invoices</small>
                </div>
              </div>

              <div className="qm-auth-feature">
                <span>
                  <Tag />
                </span>
                <div>
                  <b>Great Offers</b>
                  <small>Daily deals and discounts</small>
                </div>
              </div>

              <div className="qm-auth-feature">
                <span>
                  <Leaf />
                </span>
                <div>
                  <b>Fresh &amp; Quality Products</b>
                  <small>Groceries, essentials and more</small>
                </div>
              </div>
            </div>
          </div>

          <div className="qm-auth-bottom-curve" />
        </section>

        {/* RIGHT: EMPLOYEE LOGIN */}
        <section className="qm-auth-form-panel">
          <div className="qm-auth-card">
            <div className="qm-auth-card-brand">
              <ShoppingCart size={53} strokeWidth={2.5} />

              <div>
                <b>
                  Quick<span>Mart</span>
                </b>
                <small>Everything You Need, Just a QuickMart Away!</small>
              </div>
            </div>

            <div className="qm-auth-heading">
              <h2>Employee Sign In</h2>
              <p>Access your QuickMart employee workspace</p>
            </div>

            <form onSubmit={submit} className="qm-auth-form">
              <label htmlFor="qm-employee-email">Work Email</label>

              <div className="qm-auth-input">
                <Mail size={20} />

                <input
                  id="qm-employee-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@quickmart.com"
                  autoComplete="username"
                  required
                />
              </div>

              <label htmlFor="qm-employee-password">Password</label>

              <div className="qm-auth-input">
                <LockKeyhole size={20} />

                <input
                  id="qm-employee-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="qm-auth-eye"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              <div className="qm-auth-options">
                <span className="qm-auth-secure-note">
                  <ShieldCheck size={15} />
                  Protected employee access
                </span>

                <span className="qm-auth-coming-soon">
                  Administrator managed
                </span>
              </div>

              {error && (
                <div className="qm-auth-error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="qm-auth-submit" disabled={busy}>
                {busy ? "Signing in..." : "Sign in securely"}

                {!busy && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="qm-auth-social-divider">
              <span />
              <small>Secure employee access</small>
              <span />
            </div>

            <div className="qm-auth-social-note">
              Employee access is provided by your QuickMart administrator. Your
              assigned store and permissions are verified after login.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
