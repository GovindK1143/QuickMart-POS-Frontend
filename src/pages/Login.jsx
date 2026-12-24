import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Truck,
  Store,
  Tag,
  Leaf,
  Users,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../auth/AuthContext";

const CUSTOMER_APP_URL =
  import.meta.env.VITE_CUSTOMER_APP_URL || "http://localhost:5173";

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

  const openCustomerLogin = () => {
    window.location.assign(`${CUSTOMER_APP_URL}/login`);
  };

  async function submit(event) {
    event.preventDefault();
    setError("");

    try {
      const employee = await login(email.trim(), password);

      if (
        !["ADMIN", "STORE_MANAGER", "STORE_EMPLOYEE"].includes(employee.role)
      ) {
        throw new Error(
          "Your employee role is not permitted to access this workspace.",
        );
      }

      // Dashboard selects the correct workspace using the authenticated role.
      navigate("/dashboard", { replace: true });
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
        <section className="qm-auth-promo">
          <div className="qm-auth-brand">
            <div className="qm-auth-brand-icon">
              <ShoppingCart size={34} strokeWidth={2.5} />
            </div>

            <div>
              <div className="qm-auth-brand-name">
                Quick<span>Mart</span>
              </div>
              <small>Grocery Ordering &amp; Delivery</small>
            </div>
          </div>

          <div className="qm-auth-promo-copy">
            <span className="qm-auth-eyebrow">EMPLOYEE OPERATIONS</span>

            <h1>
              Every Store.
              <br />
              One Smarter
              <br />
              <span>Workspace.</span>
            </h1>

            <p>
              Manage store operations, serve customers faster and keep every
              transaction moving with QuickMart.
            </p>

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
                  <b>In-Store POS</b>
                  <small>Fast billing &amp; GST receipts</small>
                </div>
              </div>

              <div className="qm-auth-feature">
                <span>
                  <Tag />
                </span>
                <div>
                  <b>Store Performance</b>
                  <small>Monitor everyday operations</small>
                </div>
              </div>

              <div className="qm-auth-feature">
                <span>
                  <Leaf />
                </span>
                <div>
                  <b>Inventory Control</b>
                  <small>Store-specific stock management</small>
                </div>
              </div>
            </div>
          </div>

          <div className="qm-auth-decoration qm-auth-decoration-one" />
          <div className="qm-auth-decoration qm-auth-decoration-two" />

          <div className="qm-auth-grocery-art" aria-hidden="true">
            <span>🥬</span>
            <span>🥕</span>
            <span>🍅</span>
            <span>🥦</span>
            <span>🛒</span>
          </div>
        </section>

        <section className="qm-auth-form-panel">
          <div className="qm-auth-card">
            <div className="qm-auth-card-brand">
              <ShoppingCart size={36} />
              <div>
                <b>
                  Quick<span>Mart</span>
                </b>
                <small>Supermarket Platform</small>
              </div>
            </div>

            <div className="qm-auth-tabs">
              <button
                type="button"
                className="qm-auth-tab"
                onClick={openCustomerLogin}
              >
                <UserRound size={18} />
                Customer Login
              </button>

              <button
                type="button"
                className="qm-auth-tab active"
                aria-current="page"
              >
                <Users size={18} />
                Employee Login
              </button>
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

            <div className="qm-auth-register">
              <span>Are you a customer?</span>
              <button type="button" onClick={openCustomerLogin}>
                Customer Login
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
