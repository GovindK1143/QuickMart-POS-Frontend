import { brandLabel } from "../brand";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  RefreshCw,
  ArrowUpRight,
  ArrowRight,
  Printer,
  Download,
  Search,
  AlertTriangle,
  ShoppingCart,
  Monitor,
  Globe,
  ChevronRight,
} from "lucide-react";
import Shell from "../components/Shell";
import { useAuth } from "../auth/useAuth";
import { workspaces } from "../auth/workspace";
import { Metrics, Trend, Breakdown } from "../dashboard/Charts";
import { Detail, Drawer } from "../dashboard/Details";
import {
  money,
  stamp,
  labels,
  methods,
  storeName,
  employeeName,
  low,
} from "../dashboard/format";
import { useReport, range } from "../dashboard/useReport";
import { download } from "../dashboard/reports";

const titles = {
  sales: "Sales history",
  team: "Team performance",
  payments: "Payments",
  inventory: "Inventory",
  customers: "Customers",
  reports: "Reports",
  drawer: "Cash drawer",
};
function Table({ headers, rows, empty = "No results for this selection" }) {
  return (
    <div className="q-scroll">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, n) => (
                <td key={n}>{v ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="q-empty">{empty}</p>}
    </div>
  );
}
function Section({ title, link, children, text }) {
  return (
    <section className="q-box">
      <div className="q-flex">
        <h2>{title}</h2>
        {link && (
          <Link className="q-link" to={link}>
            View all <ArrowUpRight size={15} />
          </Link>
        )}
      </div>
      {text && <p>{text}</p>}
      {children}
    </section>
  );
}
function badge(text, good = true) {
  return (
    <span className={"q-tag " + (good ? "" : "warn")}>
      {text.replaceAll("_", " ")}
    </span>
  );
}
function Filters({ filter, update, data, admin, cashier, page }) {
  const isSales = !["inventory", "drawer", "customers"].includes(page);
  const change = (k) => (e) => update({ [k]: e.target.value });
  return (
    <div className="q-filters">
      {admin && page !== "customers" && (
        <select
          aria-label="Store"
          value={filter.storeId}
          onChange={(e) => update({ storeId: e.target.value, employeeId: "" })}
        >
          <option value="">All stores</option>
          {data?.stores?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.store_name}
            </option>
          ))}
        </select>
      )}
      {page !== "inventory" && (
        <>
          <select
            aria-label="Period"
            value={filter.period}
            onChange={(e) =>
              update(
                e.target.value === "Custom"
                  ? { period: "Custom" }
                  : range(e.target.value),
              )
            }
          >
            {[
              "Today",
              "Yesterday",
              "This week",
              "This month",
              "Last month",
              "Custom",
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          {filter.period === "Custom" && (
            <>
              <input
                aria-label="Start date"
                type="date"
                value={filter.from}
                onChange={change("from")}
              />
              <span>to</span>
              <input
                aria-label="End date"
                type="date"
                value={filter.to}
                onChange={change("to")}
              />
            </>
          )}
        </>
      )}
      {isSales && (
        <>
          {!cashier && page !== "team" && (
            <select
              aria-label="Channel"
              value={filter.channel}
              onChange={(e) =>
                update({ channel: e.target.value, employeeId: "" })
              }
            >
              <option value="ALL">All channels</option>
              <option value="POS">In store</option>
              <option value="ONLINE">Online</option>
            </select>
          )}
          <select
            aria-label="Payment method"
            value={filter.method}
            onChange={change("method")}
          >
            <option value="ALL">All methods</option>
            {methods
              .filter((m) => !cashier || ["UPI", "CASH", "CARD"].includes(m))
              .map((m) => (
                <option value={m} key={m}>
                  {labels[m]}
                </option>
              ))}
          </select>
          {!cashier && filter.channel !== "ONLINE" && (
            <select
              aria-label="Cashier"
              value={filter.employeeId}
              onChange={(e) =>
                update({
                  employeeId: e.target.value,
                  channel: e.target.value ? "POS" : filter.channel,
                })
              }
            >
              <option value="">All cashiers</option>
              {data?.people
                ?.filter((p) => p.id && p.designation === "CASHIER")
                .map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name} · {p.employee_code}
                  </option>
                ))}
            </select>
          )}
        </>
      )}
    </div>
  );
}
function History({ data, open, compact = false, personal, print = false }) {
  const [term, search] = useState(""),
    [hour, select] = useState("");
  const [status, set] = useState("");
  const orders = data.sales.entries.filter(
    (o) =>
      (!term ||
        [o.number, o.reference, o.id, o.confirmation, o.method]
          .join(" ")
          .toLowerCase()
          .includes(term.trim().toLowerCase())) &&
      (!hour || (o.completed || o.paid || o.placed)?.slice(11, 13) === hour) &&
      (!status ||
        (status === "refunded"
          ? o.refundAt
          : status === "paid"
            ? o.completed
            : !o.completed)),
  );
  const rows = (compact ? orders.slice(0, 5) : orders).map((o) => [
    <button className="q-link" onClick={() => open(o)}>
      {o.number}
    </button>,
    stamp(o.completed || o.paid || o.placed),
    ...(personal
      ? []
      : [
          labels[o.channel],
          o.channel === "POS"
            ? employeeName(data.people, o.employee)
            : "Web order",
        ]),
    labels[o.method],
    badge(o.refundAt ? "Refunded" : o.status, !!o.completed && !o.refundAt),
    <b>{money(o.amount)}</b>,
    <button
      className="q-link"
      aria-label={"Details for " + o.number}
      onClick={() => open(o)}
    >
      <ChevronRight size={16} />
    </button>,
  ]);
  return (
    <Section
      title={compact ? "Recent orders" : "Order activity"}
      link={compact ? "/sales" : null}
    >
      {!compact && !print && (
        <div className="q-filters">
          <label className="q-search">
            <Search size={16} />
            <input
              aria-label="Find an order"
              placeholder="Bill, order ID or reference"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Order hour"
            value={hour}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">All hours · IST</option>
            {Array.from({ length: 24 }, (_, i) =>
              String(i).padStart(2, "0"),
            ).map((h) => (
              <option value={h} key={h}>
                {h}:00 – {h}:59
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            value={status}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="paid">Completed</option>
            <option value="pending">Incomplete</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      )}
      <Table
        headers={[
          "Order",
          "Time",
          ...(personal ? [] : ["Channel", "Processed by"]),
          "Method",
          "Status",
          "Amount",
          "",
        ]}
        rows={rows}
      />
    </Section>
  );
}
function Stores({ data, filter }) {
  const byChannel = new Map();
  function within(value) {
    return (
      value &&
      value.slice(0, 10) >= filter.from &&
      value.slice(0, 10) <= filter.to
    );
  }
  for (const entry of data.sales.entries) {
    const key = entry.store ?? "unassigned";
    const totals = byChannel.get(key) || { POS: 0, ONLINE: 0 };
    if (within(entry.completed))
      totals[entry.channel] += Math.round(entry.amount * 100);
    if (within(entry.refundAt))
      totals[entry.channel] -= Math.round(entry.refund * 100);
    byChannel.set(key, totals);
  }
  const list = data.stores.filter(
    (s) => !filter.storeId || String(s.id) === filter.storeId,
  );
  if (data.sales.stores.unassigned)
    list.push({ id: "unassigned", store_name: "Unallocated online" });
  const rows = list
    .map((s) => ({
      ...s,
      t: data.sales.stores[s.id] || {},
      split: byChannel.get(s.id) || { POS: 0, ONLINE: 0 },
    }))
    .sort((a, b) => (b.t.net || 0) - (a.t.net || 0));
  return (
    <Section title="Store comparison">
      <Table
        headers={[
          "Store",
          "Orders",
          "In-store net",
          "Online net",
          "Gross sales",
          "Refunds",
          "Net sales",
        ]}
        rows={rows.map(({ store_name, t, split }) => [
          store_name,
          t.count || 0,
          money(split.POS / 100),
          money(split.ONLINE / 100),
          money(t.gross),
          money(t.refunded),
          <b>{money(t.net)}</b>,
        ])}
      />
    </Section>
  );
}
function Team({ data, compact, filter }) {
  const people = data.people
    .filter(
      (p) =>
        p.store_id &&
        (!filter.employeeId || String(p.id) === filter.employeeId),
    )
    .map((p) => ({ ...p, t: data.sales.employees[p.id] || {} }))
    .sort((a, b) => (b.t.net || 0) - (a.t.net || 0));
  return (
    <Section
      title="Team performance"
      text="In-store sales by employee"
      link={compact ? "/team" : null}
    >
      <Table
        headers={[
          "Employee",
          "Store",
          "Role",
          "Status",
          "Orders",
          "Net sales",
          "Collections",
        ]}
        rows={(compact ? people.slice(0, 5) : people).map((p) => [
          p.name,
          storeName(data.stores, p.store_id),
          p.designation?.replaceAll("_", " "),
          p.id
            ? badge(
                p.employment_status || p.account_status,
                p.employment_status === "ACTIVE",
              )
            : badge("No login", false),
          p.t.count || 0,
          money(p.t.net),
          money(p.t.collected),
        ])}
      />
    </Section>
  );
}
function Inventory({ data, compact }) {
  const [alerts, set] = useState(false),
    [term, search] = useState("");
  const list = data.stock.filter(
    (s) =>
      (!(compact || alerts) || low(s)) &&
      [s.name, s.sku]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase().trim()),
  );
  const count = data.stock.filter(low).length;
  return (
    <Section
      title={"Stock alerts · " + count}
      link={compact ? "/inventory" : null}
      text="Available quantity at or below the store threshold"
    >
      {!compact && (
        <div className="q-filters">
          <input
            aria-label="Find product"
            placeholder="Product or SKU"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          <button className="q-btn" onClick={() => set(!alerts)}>
            {alerts ? "Show all products" : "Only low stock"}
          </button>
        </div>
      )}
      <Table
        headers={[
          "Product",
          "Store",
          ...(compact ? [] : ["On hand", "Reserved", "Threshold"]),
          "Available",
          "Status",
        ]}
        rows={(compact ? list.slice(0, 5) : list).map((s) => [
          s.name,
          storeName(data.stores, s.store_id),
          ...(compact
            ? []
            : [s.on_hand_quantity, s.reserved_quantity, s.low_stock_threshold]),
          s.available_quantity,
          badge(
            s.available_quantity <= 0
              ? "Out of stock"
              : low(s)
                ? "Low"
                : "In stock",
            !low(s),
          ),
        ])}
        empty={compact ? "No low-stock products" : "No matching products"}
      />
    </Section>
  );
}
function Customers({ data, filter }) {
  const [term, search] = useState("");
  const counts = new Map();
  for (const e of data.sales.entries) {
    if (
      e.channel === "ONLINE" &&
      e.completed &&
      e.completed.slice(0, 10) >= filter.from &&
      e.completed.slice(0, 10) <= filter.to
    )
      counts.set(e.customer, (counts.get(e.customer) || 0) + 1);
  }
  return (
    <Section title={data.customers.length + " registered customers"}>
      <div className="q-filters">
        <input
          placeholder="Customer or email"
          aria-label="Find customer"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <Table
        headers={["Customer", "Name", "Email", "Online purchases in period"]}
        rows={data.customers
          .filter((c) =>
            [c.name, c.email]
              .join(" ")
              .toLowerCase()
              .includes(term.trim().toLowerCase()),
          )
          .map((c) => [c.id, c.name, c.email, counts.get(c.id) || 0])}
      />
    </Section>
  );
}
function Shifts({ data, personal }) {
  return (
    <Section
      title="Shift reconciliation"
      text="Entire shifts overlapping these dates, including all payment methods. Cash variance is counted minus expected."
    >
      <Table
        headers={[
          "Shift",
          ...(personal ? [] : ["Store", "Cashier"]),
          "Opened",
          "Closed",
          "Opening",
          "Cash",
          "UPI",
          "Card",
          "In / out",
          "Refunds",
          "Expected",
          "Counted",
          "Variance",
        ]}
        rows={data.shifts.map((s) => [
          "#" + s.id,
          ...(personal
            ? []
            : [
                storeName(data.stores, s.store_id),
                employeeName(data.people, s.account_id),
              ]),
          stamp(s.opened_at, true),
          s.closed_at ? stamp(s.closed_at, true) : badge("Open"),
          ...[
            s.opening,
            s.cash,
            s.upi,
            s.card,
            s.moved,
            s.refunded,
            s.expected,
          ].map((n) => money(n)),
          s.counted == null ? "—" : money(s.counted),
          s.counted == null
            ? "—"
            : badge(money(s.counted - s.expected), s.counted === s.expected),
        ])}
      />
    </Section>
  );
}
function Reconcile({ sales, filter }) {
  const rows = Object.entries(sales.methods).map(([m, t]) => [
    labels[m],
    t.payments,
    money(t.collected),
    money(t.refunded),
    money(t.netCollected),
    money(t.net),
    money(t.collected - t.gross),
  ]);
  return (
    <>
      <Section
        title="Payment reconciliation"
        text="Collections use the payment date. Sales use completion for POS and the payment date for confirmed online orders."
      >
        <Table
          headers={[
            "Method",
            "Payments",
            "Collected",
            "Refunds",
            "Net collected",
            "Net sales",
            "Timing difference",
          ]}
          rows={rows}
        />
      </Section>
      <Section
        title={filter.from === filter.to ? "Hourly summary" : "Daily summary"}
      >
        <Table
          headers={[
            "Period",
            "Orders",
            "Gross",
            "Collected",
            "Refunds",
            "Net sales",
          ]}
          rows={Object.entries(sales.trend)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, t]) => [
              key.length === 2 ? key + ":00" : key,
              t.count,
              money(t.gross),
              money(t.collected),
              money(t.refunded),
              money(t.net),
            ])}
        />
      </Section>
    </>
  );
}
function View({ data, page, filter, reload, user }) {
  const [sale, open] = useState(null);
  const { sales, drawer } = data,
    admin = user.role === "ADMIN",
    cashier = user.role === "STORE_EMPLOYEE";
  const summary = page === "overview",
    report = page === "reports",
    pay = page === "payments";
  if (page === "drawer")
    return (
      <>
        <Drawer key={drawer.id || "closed"} drawer={drawer} reload={reload} />
        <Shifts personal data={data} />
      </>
    );
  if (page === "customers") return <Customers data={data} filter={filter} />;
  if (page === "inventory") return <Inventory data={data} />;
  if (page === "team")
    return (
      <>
        <Team data={data} filter={filter} />
        <Shifts data={data} />
      </>
    );
  return (
    <>
      <Metrics sales={sales} drawer={drawer} cashier={cashier} />
      {sales.pendingCount > 0 && (
        <div className="q-message">
          <AlertTriangle size={18} />
          {money(sales.awaitingCompletion)} received for {sales.pendingCount}{" "}
          incomplete orders. Check these bills before collecting any further
          payment.
        </div>
      )}
      {(summary || report || pay) && (
        <>
          {!cashier && (
            <div className="q-channels">
              {["POS", "ONLINE"]
                .filter((c) => filter.channel === "ALL" || filter.channel === c)
                .map((c) => (
                  <div key={c} data-channel={c}>
                    {c === "POS" ? <Monitor size={19} /> : <Globe size={19} />}{" "}
                    <b>{labels[c]}</b> · {sales.channels[c]?.count || 0} orders{" "}
                    <strong>{money(sales.channels[c]?.net)}</strong>
                  </div>
                ))}
            </div>
          )}
          <div className="q-split">
            <Trend sales={sales} filter={filter} />
            <Breakdown sales={sales} />
          </div>
        </>
      )}
      {summary && cashier && (
        <Link to="/drawer" className="q-drawer-link">
          <b>{drawer.id ? "Manage shift #" + drawer.id : "Set opening cash"}</b>{" "}
          <span>
            {drawer.id
              ? "Review cash movements and close your drawer"
              : "Your first payment otherwise opens a shift with ₹0."}
          </span>
          <ArrowRight size={16} />
        </Link>
      )}
      {(pay || report) && <Reconcile sales={sales} filter={filter} />}
      {summary && !cashier && (
        <div className="q-shortcuts">
          {admin && (
            <Link to="/stores">
              <b>{data.stores.length}</b>Stores
              <ArrowUpRight size={14} />
            </Link>
          )}
          <Link to="/team">
            <b>
              {
                data.people.filter((p) => p.employment_status === "ACTIVE")
                  .length
              }
            </b>
            Active employees
            <ArrowUpRight size={14} />
          </Link>
          {admin && (
            <Link to="/customers">
              <b>{data.customers.length}</b>Registered customers
              <ArrowUpRight size={14} />
            </Link>
          )}
          <Link to="/inventory">
            <b>{data.stock.filter(low).length}</b>Stock alerts
            <ArrowUpRight size={14} />
          </Link>
        </div>
      )}
      {admin && (summary || report) && <Stores data={data} filter={filter} />}
      {!cashier && (summary || report) && filter.channel !== "ONLINE" && (
        <Team data={data} filter={filter} compact={summary} />
      )}
      {!cashier && summary && <Inventory data={data} compact />}
      {report && filter.channel !== "ONLINE" && (
        <Shifts data={data} personal={cashier} />
      )}
      <History
        data={data}
        open={open}
        compact={summary}
        personal={cashier}
        print={report}
      />
      {sale && (
        <Detail
          sale={sale}
          close={() => open(null)}
          cashier={cashier}
          reload={reload}
        />
      )}
    </>
  );
}
export default function Dashboard({ page }) {
  const { user } = useAuth();
  const admin = user.role === "ADMIN",
    cashier = user.role === "STORE_EMPLOYEE",
    title = titles[page] || workspaces[user.role].heading;
  const [filter, set] = useState(() => ({
    ...range("Today"),
    method: "ALL",
    channel:
      cashier || page === "team"
        ? "POS"
        : page === "customers"
          ? "ONLINE"
          : "ALL",
    storeId: "",
    employeeId: "",
  }));
  const update = (values) => set((f) => ({ ...f, ...values }));
  useEffect(() => {
    const timer = setInterval(
      () =>
        set((f) => (f.period === "Custom" ? f : { ...f, ...range(f.period) })),
      30000,
    );
    return () => clearInterval(timer);
  }, []);
  const { data, error, reload, live } = useReport(filter);
  return (
    <Shell title={title}>
      <div className="q-report">
        <div className="q-title">
          <div>
            <h1>{title}</h1>
            <p>
              {admin
                ? filter.storeId
                  ? storeName(data?.stores, filter.storeId)
                  : "All VillageBasket stores"
                : brandLabel(user.storeName)}{" "}
              ·{" "}
              {page === "inventory"
                ? "Current stock"
                : filter.from === filter.to
                  ? filter.from
                  : filter.from + " – " + filter.to}{" "}
              · IST
            </p>
          </div>
          <div className="q-actions">
            {data && (
              <small className={"q-live " + (live ? "connected" : "")}>
                {live ? "Live" : "Auto-refresh"} · {data.asOf.slice(11, 19)}
              </small>
            )}
            <button
              className="q-btn"
              aria-label="Refresh dashboard"
              onClick={reload}
            >
              <RefreshCw size={16} />
            </button>
            {page === "reports" ? (
              data ? (
                <>
                  <button className="q-btn" onClick={() => window.print()}>
                    <Printer size={16} />
                    Print / PDF
                  </button>
                  <button
                    className="q-action"
                    onClick={() => download(data, filter, user)}
                  >
                    <Download size={16} />
                    Excel
                  </button>
                </>
              ) : null
            ) : cashier ? (
              <Link className="q-action" to="/pos">
                <ShoppingCart size={16} />
                New sale
              </Link>
            ) : (
              <Link className="q-action" to="/reports">
                Reports <ArrowUpRight size={16} />
              </Link>
            )}
          </div>
        </div>
        <Filters
          page={page}
          filter={filter}
          data={data}
          update={update}
          admin={admin}
          cashier={cashier}
        />
        {error ? (
          <div className="q-message" role="alert">
            {error}
            <button className="q-btn" onClick={reload}>
              Try again
            </button>
          </div>
        ) : data ? (
          <View
            data={data}
            page={page}
            filter={filter}
            reload={reload}
            user={user}
          />
        ) : (
          <div className="q-box" role="status">
            Loading {title.toLowerCase()}…
          </div>
        )}
      </div>
    </Shell>
  );
}
