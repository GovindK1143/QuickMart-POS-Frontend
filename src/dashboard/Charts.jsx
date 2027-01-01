import { useState } from "react";
import {
  IndianRupee,
  ShoppingBag,
  Wallet,
  RotateCcw,
  ReceiptText,
  ChartNoAxesCombined,
} from "lucide-react";
import { money, methods, labels, colors } from "./format";
import { offsetDay } from "./useReport";
export function Metrics({ sales, drawer, cashier }) {
  const t = sales.total;
  const metrics = [
    [
      IndianRupee,
      "Net sales",
      money(t.net),
      cashier ? "After confirmed refunds" : "Gross " + money(t.gross),
    ],
    [
      ShoppingBag,
      "Completed orders",
      t.count,
      "Avg. order " + money(t.count ? t.gross / t.count : 0),
    ],
    [
      ReceiptText,
      "Payments received",
      money(t.collected),
      t.payments + " confirmed payments",
    ],
    cashier
      ? [
          Wallet,
          "Cash in drawer",
          drawer.id ? money(drawer.expected) : "Closed",
          drawer.id ? "Current shift #" + drawer.id : "No active shift",
        ]
      : [
          RotateCcw,
          "Refunds",
          money(t.refunded),
          t.refundCount + " confirmed refunds",
        ],
  ];
  return (
    <div className="q-metrics">
      {metrics.map(([Icon, title, note, small]) => (
        <div className="q-metric" key={title}>
          <div>
            <i>
              <Icon size={18} />
            </i>
            {title}
          </div>
          <strong>{note}</strong>
          <small>{small}</small>
        </div>
      ))}
    </div>
  );
}

export function Trend({ sales, filter }) {
  const [focus, select] = useState();
  const hourly = filter.from === filter.to;
  const days = hourly
    ? 24
    : 1 +
      Math.round((Date.parse(filter.to) - Date.parse(filter.from)) / 86400000);
  const points = Array.from({ length: days }, (_, i) => {
    const key = hourly ? String(i).padStart(2, "0") : offsetDay(filter.from, i);
    return {
      key,
      label: hourly ? key + ":00" : key.slice(5).split("-").reverse().join("/"),
      ...sales.trend[key],
    };
  });
  const highest = Math.max(...points.map((p) => p.gross || 0), 0),
    unit = 10 ** Math.max(0, Math.floor(Math.log10(highest || 1)) - 1),
    max = Math.ceil((highest || 4) / (unit * 4)) * unit * 4;
  const trans = points.find((p) => p.key === focus);
  return (
    <section className="q-box q-trend">
      <div className="q-flex">
        <h2>{hourly ? "Hourly" : "Daily"} sales</h2>
        <small>
          <span className="q-key" />
          Gross sales
        </small>
      </div>
      <p>
        {trans
          ? trans.label +
            "  ·  " +
            money(trans.gross) +
            "  ·  " +
            (trans.count || 0) +
            " orders"
          : "Completed orders by " + (hourly ? "hour" : "day") + " · IST"}
      </p>
      {highest > 0 ? (
        <div className="q-plot">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="q-gridline"
              style={{ bottom: 25 * i + "%" }}
            >
              <small>{money((max * i) / 4)}</small>
            </div>
          ))}
          {points.map(({ key, label, gross }, i) => (
            <button
              aria-label={label + " " + money(gross)}
              key={key}
              onMouseEnter={() => select(key)}
              onMouseLeave={() => select()}
              onFocus={() => select(key)}
              onBlur={() => select()}
            >
              <i style={{ height: ((gross || 0) / max) * 100 + "%" }} />
              {i % Math.ceil(days / 7) === 0 && <small>{label}</small>}
            </button>
          ))}
        </div>
      ) : (
        <div className="q-blank">
          <ChartNoAxesCombined size={32} />
          No completed sales in this period
        </div>
      )}
    </section>
  );
}
export function Breakdown({ sales }) {
  const all = sales.total.collected;

  const slices = methods
    .map((m, i) => {
      const value = Number(sales.methods[m]?.collected || 0),
        start = all
          ? methods
              .slice(0, i)
              .reduce(
                (sum, key) =>
                  sum + (100 * (sales.methods[key]?.collected || 0)) / all,
                0,
              )
          : 0;
      const end = start + (all ? (100 * value) / all : 0);
      return {
        m,
        value,
        color: colors[i],
        range: colors[i] + " " + start + "% " + end + "%",
      };
    })
    .filter((s) => s.value || ["CASH", "UPI", "CARD"].includes(s.m));
  return (
    <section className="q-box">
      <h2>Payment mix</h2>
      <p>Confirmed collections before refunds</p>
      <div className="q-mix">
        <div
          className="q-donut"
          style={{
            background: all
              ? "conic-gradient(" + slices.map((x) => x.range).join(",") + ")"
              : "var(--qm-primary-soft)",
          }}
        >
          <div>
            <strong>{sales.total.payments}</strong>
            <small>Payments</small>
          </div>
        </div>
        <div>
          {slices.map((s) => (
            <div className="q-legend" key={s.m}>
              <i style={{ background: s.color }} />
              {labels[s.m]}
              <b>{money(s.value)}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
