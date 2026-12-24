import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  CalendarDays,
  CheckCircle2,
  Clock3,
  IndianRupee,
  PackageCheck,
  ShoppingBag,
  Store,
  Users,
  AlertTriangle,
  ClipboardList,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import Shell from "../components/Shell";
import { useAuth } from "../auth/AuthContext";
import { storeApi } from "../api/client";

const number = (n) => new Intl.NumberFormat("en-IN").format(Number(n) || 0);

function Stat({
  icon: Icon,
  label,
  value = "—",
  tone = "blue",
  hint = "Awaiting reporting API",
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        <span className="neutral-change">
          {value === "—" ? "Not connected" : "Live data"}
        </span>
        <span>{hint}</span>
      </div>
    </div>
  );
}

function ChartPanel({ title, subtitle }) {
  return (
    <div className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span className="coming-tag">Reporting API required</span>
      </div>
      <div className="chart-empty">
        <BarChart3 size={29} />
        <b>Verified analytics will appear here</b>
        <span>
          Connect the reporting endpoints to display actual business
          performance.
        </span>
      </div>
    </div>
  );
}

function Action({ to, icon: Icon, title, sub }) {
  return (
    <Link className="dashboard-action" to={to}>
      <Icon size={18} />
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <ArrowUpRight size={16} />
    </Link>
  );
}

function AdminDashboard({ user }) {
  const [data, setData] = useState({
    stores: [],
    employees: [],
    loading: true,
    error: "",
  });

  const [period, setPeriod] = useState("Last 30 Days");

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const [s, e] = await Promise.all([
          storeApi.list(),
          storeApi.listEmployees(),
        ]);

        const stores = Array.isArray(s)
          ? s
          : Array.isArray(s?.data)
            ? s.data
            : [];
        const employees = Array.isArray(e)
          ? e
          : Array.isArray(e?.data)
            ? e.data
            : [];

        if (active) {
          setData({ stores, employees, loading: false, error: "" });
        }
      } catch (err) {
        if (active) {
          setData((v) => ({
            ...v,
            loading: false,
            error:
              err.response?.data?.message ||
              "Unable to load live store and employee data.",
          }));
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const stores = data.stores;
  const employees = data.employees;

  const activeStores = stores.filter(
    (x) => String(x.status || "").toUpperCase() === "ACTIVE",
  ).length;

  const activeEmployees = employees.filter(
    (x) => String(x.employmentStatus || "").toUpperCase() === "ACTIVE",
  ).length;

  const StatCard = ({
    icon: Icon,
    label,
    value = "—",
    tone = "blue",
    foot = "Reporting API required",
    live = false,
  }) => (
    <div className="sa-stat">
      <div className={`sa-stat-icon ${tone}`}>
        <Icon size={22} />
      </div>
      <div className="sa-stat-label">{label}</div>
      <div className="sa-stat-value">{value}</div>
      <div className="sa-stat-foot">
        <span className={live ? "sa-live" : "sa-pending"}>
          {live ? "Live data" : "Not connected"}
        </span>
        <small>{foot}</small>
      </div>
    </div>
  );

  const ChartPlaceholder = ({ title, subtitle }) => (
    <section className="sa-panel">
      <div className="sa-panel-head">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span className="sa-api-tag">API required</span>
      </div>
      <div className="sa-chart-placeholder">
        <BarChart3 size={30} />
        <b>Verified analytics will appear here</b>
        <span>
          Connect the reporting API to display real QuickMart figures.
        </span>
      </div>
    </section>
  );

  const QuickLink = ({ to, icon: Icon, title, sub }) => (
    <Link to={to} className="sa-quick-link">
      <Icon size={17} />
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <ArrowUpRight size={15} />
    </Link>
  );

  const periods = [
    "Today",
    "Yesterday",
    "Last 7 Days",
    "Last 30 Days",
    "This Month",
  ];

  return (
    <Shell
      title="Admin Dashboard (Platform Level)"
      subtitle="Platform-wide command centre for QuickMart operations."
    >
      <div className="sa-topline">
        <div>
          <span className="sa-kicker">PLATFORM OVERVIEW</span>
          <h2>Real-time performance across all stores</h2>
        </div>

        <div className="sa-periods" role="group" aria-label="Reporting period">
          {periods.map((x) => (
            <button
              type="button"
              key={x}
              className={period === x ? "selected" : ""}
              onClick={() => setPeriod(x)}
            >
              {x}
            </button>
          ))}
        </div>
      </div>

      {data.error && <div className="error-box">{data.error}</div>}

      {/* Platform KPI cards */}
      <div className="sa-stats">
        <StatCard
          icon={ShoppingBag}
          label="Total orders"
          foot="Order reporting API required"
          tone="blue"
        />
        <StatCard
          icon={IndianRupee}
          label="Total revenue"
          foot="Payment / reporting API required"
          tone="pink"
        />
        <StatCard
          icon={Store}
          label="Total stores"
          value={data.loading ? "…" : number(stores.length)}
          foot={`${number(activeStores)} active stores`}
          tone="green"
          live={!data.loading}
        />
        <StatCard
          icon={Users}
          label="Total users"
          foot="Customer user summary API required"
          tone="purple"
        />
        <StatCard
          icon={PackageCheck}
          label="Total products"
          foot="Product Service summary API required"
          tone="gold"
        />
      </div>

      {/* Order, revenue and status analytics */}
      <div className="sa-charts-row">
        <ChartPlaceholder
          title="Order trend"
          subtitle={`Orders and delivered orders · ${period}`}
        />
        <ChartPlaceholder
          title="Revenue trend"
          subtitle={`Revenue performance · ${period}`}
        />
        <ChartPlaceholder
          title="Orders by status"
          subtitle="Delivered, confirmed, pending and cancelled"
        />
      </div>

      {/* Store performance, products and stock alerts */}
      <div className="sa-data-row">
        <section className="sa-panel sa-table-panel">
          <div className="sa-panel-head">
            <div>
              <h3>
                <Store size={16} /> Stores performance
              </h3>
              <p>Store locations · sales metrics require the reporting API</p>
            </div>
            <Link className="sa-view-link" to="/stores">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          {data.loading ? (
            <div className="sa-table-empty">Loading store records…</div>
          ) : stores.length ? (
            <div className="sa-table-wrap">
              <table className="sa-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Store</th>
                    <th>City</th>
                    <th>Orders</th>
                    <th>Revenue</th>
                    <th>Growth</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.slice(0, 6).map((st, i) => (
                    <tr key={st.id}>
                      <td>{i + 1}</td>
                      <td>
                        <b>{st.storeName || "Unnamed store"}</b>
                        <small>{st.storeCode || "—"}</small>
                      </td>
                      <td>{st.city || "—"}</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="sa-table-empty">No stores found.</div>
          )}
        </section>

        <ChartPlaceholder
          title="Top selling products"
          subtitle={`Best-performing products · ${period}`}
        />

        <ChartPlaceholder
          title="Low stock alerts"
          subtitle="Products requiring replenishment"
        />
      </div>

      {/* Order status analytics and quick insights */}
      <div className="sa-bottom-row">
        <ChartPlaceholder
          title="Order status analytics (trend)"
          subtitle={`Order status breakdown over time · ${period}`}
        />

        <section className="sa-panel sa-insights">
          <div className="sa-panel-head">
            <div>
              <h3>Quick insights</h3>
              <p>Live operational facts from connected services</p>
            </div>
            <TrendingUp size={18} />
          </div>

          <div className="sa-insight">
            <Store size={17} />
            <span>
              <b>
                {data.loading
                  ? "Loading store count…"
                  : `${number(stores.length)} stores registered`}
              </b>
              <small>
                {data.loading
                  ? ""
                  : `${number(activeStores)} active · ${number(stores.length - activeStores)} inactive or other status`}
              </small>
            </span>
          </div>

          <div className="sa-insight">
            <Users size={17} />
            <span>
              <b>
                {data.loading
                  ? "Loading employee count…"
                  : `${number(employees.length)} employee profiles`}
              </b>
              <small>
                {data.loading
                  ? ""
                  : `${number(activeEmployees)} active employee profiles`}
              </small>
            </span>
          </div>

          <div className="sa-insight">
            <PackageCheck size={17} />
            <span>
              <b>Product approvals</b>
              <small>
                Connect Product Service approval summary to show pending
                reviews.
              </small>
            </span>
          </div>

          <div className="sa-insight">
            <IndianRupee size={17} />
            <span>
              <b>Revenue and order trends</b>
              <small>
                Awaiting verified order and payment reporting endpoints.
              </small>
            </span>
          </div>
        </section>

        <section className="sa-panel sa-operations">
          <div className="sa-panel-head">
            <div>
              <h3>Platform operations</h3>
              <p>Central administration shortcuts</p>
            </div>
          </div>

          <div className="sa-operations-links">
            <QuickLink
              to="/stores"
              icon={Store}
              title="Manage stores"
              sub="Locations, status and fulfilment"
            />
            <QuickLink
              to="/employees"
              icon={Users}
              title="Users & employees"
              sub="Employee accounts and store assignments"
            />
            <QuickLink
              to="/approvals"
              icon={PackageCheck}
              title="Product approvals"
              sub="Review submitted products"
            />
            <QuickLink
              to="/reports"
              icon={BarChart3}
              title="Reports & analytics"
              sub="Platform revenue and operations"
            />
          </div>
        </section>
      </div>
    </Shell>
  );
}

function ManagerDashboard({ user }) {
  return (
    <Shell
      title="Store Manager dashboard"
      subtitle={`${user?.storeName || "Assigned store"} · Store operations and performance.`}
    >
      <div className="workspace-banner manager-banner">
        <div>
          <span className="eyebrow light">STORE OPERATIONS</span>
          <h2>Run your store. Serve every customer.</h2>
          <p>
            Monitor daily sales, orders, inventory and team activity for your
            assigned location.
          </p>
        </div>
        <div className="banner-mark">
          <ShoppingBag size={35} />
        </div>
      </div>

      <div className="section-row">
        <div>
          <h2>Store performance</h2>
          <p>
            Store-scoped metrics will populate when the reporting APIs are
            connected.
          </p>
        </div>
        <span className="date-tag">
          <CalendarDays size={14} /> Today
        </span>
      </div>

      <div className="stats-grid">
        <Stat
          icon={IndianRupee}
          label="Today's sales"
          tone="green"
          hint="Store sales summary API required"
        />
        <Stat
          icon={ClipboardList}
          label="Orders / bills"
          tone="blue"
          hint="Store transaction summary API required"
        />
        <Stat
          icon={Clock3}
          label="Pending orders"
          tone="pink"
          hint="Order status API required"
        />
        <Stat
          icon={AlertTriangle}
          label="Low-stock products"
          tone="orange"
          hint="Inventory summary API required"
        />
      </div>

      <div className="dashboard-grid admin-grid">
        <ChartPanel
          title="Store sales trend"
          subtitle="Daily sales for your assigned store"
        />
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Store operations</h3>
              <p>Monitor and manage your assigned store</p>
            </div>
          </div>
          <div className="dashboard-actions">
            <Action
              to="/sales"
              icon={ShoppingBag}
              title="Sales history"
              sub="Completed transactions and receipts"
            />
            <Action
              to="/inventory"
              icon={Boxes}
              title="Inventory"
              sub="Stock levels and low-stock items"
            />
            <Action
              to="/reports"
              icon={TrendingUp}
              title="Store reports"
              sub="Sales and store performance"
            />
          </div>
        </div>
      </div>

      <div className="manager-note">
        <CheckCircle2 size={18} />
        <div>
          <b>Store access is restricted</b>
          <span>
            Your workspace is linked to{" "}
            {user?.storeName || "your assigned store"}. Store-specific data must
            be enforced by backend authorization.
          </span>
        </div>
      </div>
    </Shell>
  );
}

export default function Dashboard() {
  const { user } = useAuth();

  if (user?.role === "ADMIN") return <AdminDashboard user={user} />;
  if (user?.role === "STORE_MANAGER") return <ManagerDashboard user={user} />;

  return (
    <Shell
      title="Cashier workspace"
      subtitle={`${user?.storeName || "Assigned store"} · Fast, accurate in-store billing.`}
    >
      <div className="workspace-banner cashier-banner">
        <div>
          <span className="eyebrow light">QUICKMART POS</span>
          <h2>Ready for the next customer?</h2>
          <p>
            Scan products, build the bill, collect payment and print an 80mm
            receipt.
          </p>
          <Link to="/pos" className="banner-cta">
            Open billing counter <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="banner-mark">
          <ShoppingBag size={35} />
        </div>
      </div>

      <div className="cashier-tiles">
        <Action
          to="/pos"
          icon={ShoppingBag}
          title="New bill"
          sub="Start scanning products"
        />
        <Action
          to="/sales"
          icon={Clock3}
          title="Sales history"
          sub="Find a completed bill"
        />
      </div>
    </Shell>
  );
}
