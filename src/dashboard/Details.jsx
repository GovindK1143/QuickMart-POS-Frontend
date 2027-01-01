import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { money, stamp, labels } from "./format";
import client from "../api/client";
import { brandLabel } from "../brand";

export function Dialog({ close, title, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog aria-label={title} ref={ref} onCancel={close} className="q-dialog">
      <div className="q-flex">
        <h2>{title}</h2>
        <button onClick={close} aria-label="Close dialog">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Detail({ sale, close, reload, cashier }) {
  const [details, set] = useState(),
    [confirm, setConfirm] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const url = "/pos/dashboard/orders/" + sale.channel + "/" + sale.id;
  useEffect(() => {
    const c = new AbortController();
    client
      .get(url, { signal: c.signal })
      .then((r) => set(r.data))
      .catch(() => {
        if (!c.signal.aborted) fail("Unable to retrieve order details.");
      });
    return () => c.abort();
  }, [url]);
  async function save(event) {
    event.preventDefault();
    wait(true);
    try {
      await client.post(url + "/refund-confirmations", {
        amount: details.order.amount,
        reference: new FormData(event.currentTarget).get("reference").trim(),
      });
      reload();
      close();
    } catch (e) {
      fail(
        e.response?.data?.message ||
          "Check the reference and the cashier’s open shift, then refresh.",
      );
      wait(false);
    }
  }
  const o = details?.order;
  return (
    <Dialog close={close} title={sale.number}>
      {error && <p role="alert">{error}</p>}
      {!details && !error && <p>Loading order…</p>}
      {o && (
        <>
          <p>
            {labels[o.channel]} · {stamp(o.placed)} ·{" "}
            {o.refundAt ? "Refunded" : o.status.replaceAll("_", " ")}
          </p>
          {details.lines.map((line, i) => (
            <div className="q-line" key={i}>
              <div>
                <b>{brandLabel(line.name)}</b>
                <small>
                  {line.quantity} × {money(line.price)}
                </small>
              </div>
              <b>{money(line.amount)}</b>
            </div>
          ))}
          {o.delivery > 0 && (
            <div className="q-line">
              Delivery <b>{money(o.delivery)}</b>
            </div>
          )}
          <div className="q-line">
            <strong>Total</strong>
            <strong>{money(o.amount)}</strong>
          </div>
          <div className="q-line">
            {labels[o.method]} · {o.payment}
            <span>{stamp(o.paid)}</span>
          </div>
          {o.reference && <p>Reference {o.reference}</p>}
          {o.cashReceived != null && (
            <p>
              Received {money(o.cashReceived)} · Change{" "}
              {money(o.changeReturned)}
            </p>
          )}
          {o.inventory && <p>Stock deduction · {o.inventory}</p>}
          {o.refundAt ? (
            <div className="q-message">
              Refund of {money(o.refund)} recorded {stamp(o.refundAt)} ·{" "}
              {o.confirmation}
            </div>
          ) : (
            !cashier &&
            o.completed &&
            (confirm ? (
              <form onSubmit={save}>
                <p>
                  Only record a full refund already paid to the customer. This
                  entry updates reporting and any cash payout. It does not
                  transfer money or return stock.
                </p>
                <label>
                  Refund confirmation reference
                  <input
                    name="reference"
                    required
                    minLength={4}
                    maxLength={100}
                    pattern="[A-Za-z0-9._\/\-]{4,100}"
                  />
                </label>
                <label className="q-check">
                  <input required type="checkbox" />I verified the completed
                  refund of {money(o.amount)}
                </label>
                <button className="q-action" disabled={busy}>
                  Record confirmed refund
                </button>
              </form>
            ) : (
              <button className="q-action" onClick={() => setConfirm(true)}>
                Record existing refund
              </button>
            ))
          )}
        </>
      )}
    </Dialog>
  );
}
export function Drawer({ drawer, reload }) {
  const [mode, set] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [amount, change] = useState("");
  const request = useRef(null);
  const actions = {
    OPEN: "Open shift",
    CLOSE: "Close shift",
    IN: "Cash in",
    OUT: "Cash out",
  };
  function start(action) {
    change("");
    fail("");
    request.current = crypto.randomUUID();
    set(action);
  }
  async function save(event) {
    event.preventDefault();
    wait(true);
    try {
      await client.post("/pos/dashboard/drawer", {
        action: mode,
        amount,
        shiftId: drawer.id ?? null,
        reason: new FormData(event.currentTarget).get("reason"),
        requestKey: request.current,
      });
      set("");
      reload();
    } catch (e) {
      fail(
        e.response?.data?.message ||
          "Unable to confirm change. Refresh the drawer before retrying.",
      );
      reload();
    } finally {
      wait(false);
    }
  }
  return (
    <section className="q-box">
      <div className="q-flex">
        <h2>
          {drawer.id
            ? "Shift #" + drawer.id + " · " + stamp(drawer.opened_at, true)
            : "No open shift"}
        </h2>
        <div className="q-actions">
          {(drawer.id ? ["IN", "OUT", "CLOSE"] : ["OPEN"]).map((action) => (
            <button
              className={
                ["OPEN", "CLOSE"].includes(action) ? "q-action" : "q-btn"
              }
              key={action}
              onClick={() => start(action)}
            >
              {actions[action]}
            </button>
          ))}
        </div>
      </div>
      {drawer.id ? (
        <>
          <div className="q-drawer">
            {[
              ["Opening", drawer.opening],
              ["Cash sales", drawer.cash],
              ["Cash in / out", drawer.moved],
              ["Cash refunds", drawer.refunded],
              ["Expected cash", drawer.expected],
            ].map(([title, value]) => (
              <div key={title}>
                <small>{title}</small>
                <strong>{money(value)}</strong>
              </div>
            ))}
          </div>
          {drawer.movements.map((m, i) => (
            <div className="q-line" key={i}>
              <span>
                {stamp(m.recorded_at, true)} · {m.reason}
              </span>
              <b>{money(m.delta)}</b>
            </div>
          ))}
        </>
      ) : (
        <p>
          Enter your starting cash before billing. Otherwise your first payment
          opens a shift with ₹0 opening cash.
        </p>
      )}
      {mode && (
        <Dialog title={actions[mode]} close={() => set("")}>
          <form onSubmit={save}>
            <label>
              {mode === "OPEN"
                ? "Opening cash"
                : mode === "CLOSE"
                  ? "Counted cash"
                  : "Amount"}{" "}
              (₹)
              <input
                autoFocus
                type="number"
                min={["IN", "OUT"].includes(mode) ? "0.01" : "0"}
                step="0.01"
                value={amount}
                onChange={(e) => change(e.target.value)}
                required
              />
            </label>
            {mode === "CLOSE" && (
              <p>
                Expected {money(drawer.expected)} · Variance{" "}
                {amount ? money(amount - drawer.expected) : "—"}
              </p>
            )}
            {["IN", "OUT"].includes(mode) && (
              <label>
                Reason
                <input required name="reason" maxLength={180} />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="q-action" disabled={busy}>
              {actions[mode]}
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
}
