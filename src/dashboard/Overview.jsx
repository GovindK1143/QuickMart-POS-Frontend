import { Link } from "react-router-dom";
import {
  Store,
  Users,
  ShoppingBag,
  ShoppingCart,
  Receipt,
  Boxes,
  Wallet,
  AlertTriangle,
  ChartNoAxesCombined,
  ArrowUpRight,
} from "lucide-react";
import { Trend } from "./Charts";
import { money, stamp, low } from "./format";

function Panel({ title, to, children }) {
  return (
    <section className="q-box">
      <div className="q-flex">
        <h2>{title}</h2>
        {to && (
          <Link className="q-link" to={to}>
            View all <ArrowUpRight size={15} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
function Status({ entries }) {
  const colors = {
    COMPLETED: "#16a34a",
    DELIVERED: "#16a34a",
    CONFIRMED: "#1263ed",
    PENDING: "#f6ab15",
    CANCELLED: "#e91e8c",
    REFUNDED: "#9b4485",
    DRAFT: "#8694ac",
  };
  const counts = new Map();
  for (const e of entries) {
    const status = e.refundAt ? "REFUNDED" : e.status || "UNKNOWN";
    counts.set(status, (counts.get(status) || 0) + 1);
  }
  let angle = 0;
  const segments = [];
  for (const [label, count] of counts) {
    const start = angle;
    angle += (360 * count) / entries.length;
    const color = colors[label] || "#5b76aa";
    segments.push({
      label,
      count,
      color,
      arc: color + " " + start + "deg " + angle + "deg",
    });
  }
  return (
    <Panel title="Orders by status">
      <div className="q-mix">
        <div
          className="q-donut"
          style={{
            background: entries.length
              ? "conic-gradient(" + segments.map((x) => x.arc).join(",") + ")"
              : "var(--qm-primary-soft)",
          }}
        >
          <div>
            <strong>{entries.length}</strong>
            <small>Orders</small>
          </div>
        </div>
        <div>
          {segments.map(({ color, label, count }) => (
            <div key={label} className="q-legend">
              <i style={{ background: color }} />
              <span>{label.toLowerCase().replaceAll("_", " ")}</span>
              <b title={count + " orders"}>
                {Math.round((100 * count) / entries.length)}%
              </b>
            </div>
          ))}
          {!entries.length && <small>No orders in this period</small>}
        </div>
      </div>
    </Panel>
  );
}
function InventorySummary({ stock }) {
  const out = stock.filter((s) => s.available_quantity <= 0).length;
  const rows = [
    ["Total products", stock.length],
    ["In stock", stock.length - stock.filter(low).length],
    ["Low stock", stock.filter(low).length - out],
    ["Out of stock", out],
  ];
  return (
    <Panel to="/inventory" title="Inventory summary">
      <div className="vb-stats">
        {rows.map(([label, n]) => (
          <div key={label}>
            <Boxes size={20} />
            {label}
            <b>{n}</b>
          </div>
        ))}
      </div>
    </Panel>
  );
}
function QuickActions() {
  return (
    <Panel title="Quick actions">
      <div className="vb-actions">
        {[
          [ShoppingCart, "New POS Sale", "/pos"],
          [ChartNoAxesCombined, "View my sales", "/sales"],
          [Boxes, "Check inventory", "/products"],
          [Wallet, "Manage cash drawer", "/drawer"],
        ].map(([Icon, name, url]) => (
          <Link key={url} className="q-btn" to={url}>
            <Icon size={17} />
            {name}
          </Link>
        ))}
      </div>
    </Panel>
  );
}
export default function Overview({ data, filter, admin, cashier, open }) {
  const { sales, stock, stores, people, customers, drawer } = data;
  const t = sales.total;
  const metrics = [
    [
      ShoppingBag,
      cashier ? "My sales" : "Net sales",
      money(t.net),
      "Gross " + money(t.gross),
    ],
    [
      ShoppingCart,
      cashier ? "Bills" : "Completed orders",
      t.count,
      t.payments + " payments",
    ],
    ...(admin
      ? [
          [Store, "Total stores", stores.length, "Across all locations"],
          [
            Users,
            "Registered customers",
            customers.length,
            "Customer accounts",
          ],
        ]
      : cashier
        ? [
            [
              Receipt,
              "Payments received",
              money(t.collected),
              money(t.refunded) + " refunded",
            ],
            [
              Wallet,
              "Cash in drawer",
              drawer.id ? money(drawer.expected) : "Closed",
              drawer.id ? "Shift #" + drawer.id : "No active shift",
            ],
          ]
        : [
            [
              Receipt,
              "Avg. order value",
              money(t.count ? t.gross / t.count : 0),
              "Before refunds",
            ],
            [
              AlertTriangle,
              "Stock alerts",
              stock.filter(low).length,
              "Low or unavailable",
            ],
          ]),
  ];
  const recent = sales.entries.slice(0, 5);
  return (
    <>
      <div className="q-metrics vb-metrics">
        {metrics.map(([Icon, title, note, detail]) => (
          <section className="q-metric" key={title}>
            <Icon />
            <div>
              {title}
              <strong>{note}</strong>
              <small>{detail}</small>
            </div>
          </section>
        ))}
      </div>
      <div className="q-split">
        <Trend
          sales={sales}
          filter={filter}
          color={admin ? "#e91e8c" : cashier ? "#16a34a" : null}
        />
        {admin ? (
          <Status entries={sales.entries} />
        ) : cashier ? (
          <QuickActions />
        ) : (
          <InventorySummary stock={stock} />
        )}
      </div>
      <div className="q-split vb-lists">
        {admin && (
          <Panel title="Store performance" to="/stores">
            <div className="q-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Store</th>
                    <th>Net sales</th>
                    <th>Orders</th>
                    <th>Stock alerts</th>
                  </tr>
                </thead>
                <tbody>
                  {stores
                    .filter(
                      (s) => !filter.storeId || String(s.id) === filter.storeId,
                    )
                    .map((s) => {
                      const rows = stock.filter((i) => i.store_id === s.id);
                      return (
                        <tr key={s.id}>
                          <td>{s.store_name}</td>
                          <td>{money(sales.stores[s.id]?.net)}</td>
                          <td>{sales.stores[s.id]?.count || 0}</td>
                          <td>{rows.length ? rows.filter(low).length : "—"}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
        <Panel
          title={
            cashier
              ? "Recent POS bills"
              : admin
                ? "Recent orders"
                : "Recent store orders"
          }
          to="/sales"
        >
          {!recent.length ? (
            <p className="q-empty">No orders in this period</p>
          ) : (
            <div className="q-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{cashier ? "Bill" : "Order"}</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.channel + o.id}>
                      <td>
                        <button className="q-link" onClick={() => open(o)}>
                          {o.number || "#" + o.id}
                        </button>
                        <small>
                          {stamp(o.completed || o.paid || o.placed)}
                        </small>
                      </td>
                      <td>{money(o.amount)}</td>
                      <td>
                        <span
                          className={
                            "vb-order-status " +
                            (o.refundAt ? "REFUNDED" : o.status)
                          }
                        >
                          {(o.refundAt ? "Refunded" : o.status || "Unknown")
                            .replaceAll("_", " ")
                            .toLowerCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        {cashier ? (
          <Panel title="My shift">
            <div className="vb-stats">
              <div>
                <Wallet />
                {drawer.id ? "Active shift #" + drawer.id : "No active shift"}
              </div>
              {drawer.id && (
                <>
                  <div>
                    Started<b>{stamp(drawer.opened_at, true)}</b>
                  </div>
                  <div>
                    Expected cash<b>{money(drawer.expected)}</b>
                  </div>
                </>
              )}
              <Link to="/drawer" className="q-btn">
                {drawer.id ? "Manage or end shift" : "Open shift"}
              </Link>
            </div>
          </Panel>
        ) : (
          !admin && (
            <Panel title={"Store staff (" + people.length + ")"} to="/team">
              <div className="q-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Role</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {people.slice(0, 5).map((p) => (
                      <tr key={p.employee_code}>
                        <td>{p.name}</td>
                        <td>{p.designation?.replaceAll("_", " ")}</td>
                        <td>{p.employment_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )
        )}
      </div>
    </>
  );
}
