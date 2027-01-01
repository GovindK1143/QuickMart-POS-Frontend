import BrandLogo from "../components/BrandLogo";
import { brandLabel } from "../brand";
import { useEffect, useRef, useState } from "react";
import {
  Barcode,
  Search,
  ShoppingCart,
  ArrowRight,
  RefreshCw,
  PackageSearch,
} from "lucide-react";
import Shell from "../components/Shell";
import { posApi } from "../api/client";
import { useAuth } from "../auth/useAuth";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const fmt = (value) => currency.format(Number(value) || 0);
const pendingMessage =
  "Payment recorded. Retry checkout on this bill. Do not collect payment again.";
const unknownMessage =
  "Checkout status is unknown. Check this bill before collecting any further payment.";

// Keep only the sale ID across reloads. The server checks ownership and payment status.
async function openBill(storeId, storageKey) {
  const savedId = sessionStorage.getItem(storageKey);
  if (!savedId) {
    const created = await posApi.createSale(Number(storeId));
    sessionStorage.setItem(storageKey, String(created.id));
    return created;
  }
  const bill = await posApi.getSale(savedId);
  if (String(bill.id) !== savedId || Number(bill.storeId) !== Number(storeId)) {
    throw new Error("The saved bill could not be verified.");
  }
  return bill;
}

function Receipt({ receipt }) {
  return (
    <div className="receipt-print">
      <div className="receipt-brand"><BrandLogo /></div>
      <div className="receipt-center">
        {brandLabel(receipt.storeName)}
        <br />
        {receipt.storeAddress}
      </div>
      <hr />
      <div>Invoice {receipt.invoiceNumber}</div>
      <div>{new Date(receipt.issuedAt).toLocaleString("en-IN")}</div>
      <div>Cashier {receipt.cashier}</div>
      <hr />
      <div className="receipt-items">
        {receipt.items.map((item, index) => (
          <div key={index}>
            <span>
              {brandLabel(item.productName)} × {item.quantity}
            </span>
            <b>{fmt(item.lineTotal)}</b>
          </div>
        ))}
      </div>
      <hr />
      <div className="receipt-line">
        <span>Subtotal</span>
        <b>{fmt(receipt.subtotal)}</b>
      </div>
      <div className="receipt-line">
        <span>Tax</span>
        <b>{fmt(receipt.totalTax)}</b>
      </div>
      <div className="receipt-line receipt-grand">
        <span>TOTAL</span>
        <b>{fmt(receipt.grandTotal)}</b>
      </div>
      <div className="receipt-line">
        <span>Payment</span>
        <b>{receipt.paymentMethod}</b>
      </div>
      {receipt.paymentReference && (
        <div className="receipt-line">
          <span>Reference</span>
          <b>{receipt.paymentReference}</b>
        </div>
      )}
      {receipt.cashReceived != null && (
        <div className="receipt-line">
          <span>Cash received</span>
          <b>{fmt(receipt.cashReceived)}</b>
        </div>
      )}
      {receipt.changeReturned != null && (
        <div className="receipt-line">
          <span>Change</span>
          <b>{fmt(receipt.changeReturned)}</b>
        </div>
      )}
      <hr />
      <div className="receipt-center">
        Thank you for shopping with VillageBasket!
      </div>
    </div>
  );
}

export default function Pos() {
  const { user } = useAuth();
  const storeId = user?.storeId;
  const storageKey = "qm_checkout_" + user.id + "_" + storeId;
  const [sale, setSale] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(Boolean(storeId));
  const [error, setError] = useState("");
  const [cash, setCash] = useState("");
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [retryPayment, setRetryPayment] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const input = useRef(null);
  const opening = useRef(null);

  // Reuse the same request when React Strict Mode runs mount effects twice.
  useEffect(() => {
    if (!storeId) return;
    let active = true;
    opening.current ??= openBill(storeId, storageKey);
    opening.current
      .then(
        (bill) => {
          if (active) setSale(bill);
        },
        () => {
          if (active)
            setError("Unable to load the bill. Retry before starting a sale.");
        },
      )
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [storeId, storageKey]);

  const items = sale?.items ?? [];
  const total = Number(sale?.totalAmount ?? 0);
  const completed = sale?.transactionStatus === "COMPLETED";
  const paid =
    sale?.paymentStatus === "SUCCESS" ||
    sale?.transactionStatus === "PAYMENT_PENDING";
  const pending = !completed && (paid || Boolean(retryPayment));
  const editable = sale?.transactionStatus === "DRAFT" && !pending && !busy;
  const invalidPayment =
    method === "CASH"
      ? !cash.trim() || !Number.isFinite(Number(cash)) || Number(cash) < total
      : !reference.trim();
  const canCheckout =
    !busy &&
    (editable || pending) &&
    items.length > 0 &&
    (Boolean(retryPayment) || !invalidPayment);

  async function newBill() {
    if (busy || pending || !storeId) return;
    if (editable && !items.length) {
      input.current?.focus();
      return;
    }
    if (
      editable &&
      !window.confirm("Leave this unpaid draft and start another bill?")
    )
      return;
    sessionStorage.removeItem(storageKey);
    await startNextBill(false);
  }

  async function startNextBill(afterCheckout) {
    setBusy(true);
    setError("");
    try {
      if (completed || afterCheckout) sessionStorage.removeItem(storageKey);
      const next = await openBill(storeId, storageKey);
      setSale(next);
      setCode("");
      setCash("");
      setReference("");
      if (!afterCheckout) setReceipt(null);
      setRetryPayment(null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not open a bill. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function add(event) {
    event.preventDefault();
    if (!editable || !code.trim()) return;
    setBusy(true);
    setError("");
    try {
      const lookup = await posApi.lookup(Number(storeId), code.trim());
      const product = lookup.product || lookup;
      const productId = product.productId || product.id;
      if (!productId)
        throw new Error("Product lookup did not return a product ID.");
      const updated = await posApi.addItem(sale.id, {
        productId: Number(productId),
        quantity: 1,
      });
      setSale(updated.sale || updated);
      setCode("");
      input.current?.focus();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Product could not be added.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function loadReceipt(id) {
    setBusy(true);
    setError("");
    try {
      const data = await posApi.receipt(id);
      if (!data?.invoiceNumber || !Array.isArray(data.items))
        throw new Error("Invalid receipt");
      setReceipt(data);
      await startNextBill(true);
    } catch {
      setError(
        "Sale completed. The receipt could not be loaded. Retry the receipt only.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function checkout() {
    if (!canCheckout) return;
    const payload =
      retryPayment ||
      (method === "CASH"
        ? { paymentMethod: method, cashReceived: Number(cash) }
        : { paymentMethod: method, paymentReference: reference.trim() });
    setBusy(true);
    setError("");
    try {
      setReceipt(null);
      sessionStorage.setItem(storageKey, String(sale.id));
      const result = await posApi.checkout(sale.id, payload);
      if (result?.sale?.id !== sale.id)
        throw new Error("Unexpected checkout response");
      if (
        result.completed === false &&
        result.sale.transactionStatus === "PAYMENT_PENDING"
      ) {
        // The POS service returns HTTP 202 when inventory confirmation is pending.
        setSale(result.sale);
        setRetryPayment(payload);
        return;
      }
      if (
        result.completed !== true ||
        result.sale.transactionStatus !== "COMPLETED"
      ) {
        throw new Error("Unconfirmed checkout");
      }
      setSale(result.sale);
      setRetryPayment(null);
      await loadReceipt(sale.id);
    } catch (err) {
      const status = err.response?.status;
      if (status >= 400 && status < 500 && status !== 408) {
        setError(
          err.response?.data?.message ||
            "Check the original payment details and retry.",
        );
      } else {
        // A lost response can follow a successful server commit. Keep the exact request.
        setRetryPayment(payload);
        setError(unknownMessage);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell
      title="Cashier POS / In-store billing"
      subtitle={
        (brandLabel(user.storeName) || "Assigned store") +
        " · Scan, bill, collect payment and print receipts."
      }
    >
      {(completed || receipt) && (
        <div className="receipt-success panel" role="status">
          <div>
            <b>Sale completed successfully</b>
            <span>{receipt?.invoiceNumber || sale.transactionNumber}</span>
          </div>
          {receipt ? (
            <>
              <button className="primary-btn" onClick={() => window.print()}>
                Print 80mm receipt
              </button>
              {!completed && (
                <button className="subtle-btn" onClick={() => setReceipt(null)}>
                  Close
                </button>
              )}
            </>
          ) : (
            <button
              className="primary-btn"
              disabled={busy}
              onClick={() => loadReceipt(sale.id)}
            >
              Load receipt
            </button>
          )}
        </div>
      )}
      <div className="pos-layout">
        <div className="panel pos-work">
          <div className="panel-head">
            <div>
              <h3>{sale?.transactionNumber || "New transaction"}</h3>
              <p>Store counter · {brandLabel(user.storeName) || "Assigned store"}</p>
            </div>
            <span className="live-pill">
              {completed
                ? "Completed"
                : pending
                  ? "Pending"
                  : busy
                    ? "Working"
                    : sale
                      ? "Ready"
                      : "Unavailable"}
            </span>
          </div>
          <form className="scan-form" onSubmit={add}>
            <div className="scan-input">
              <Barcode />
              <input
                ref={input}
                value={code}
                readOnly={!editable}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Scan barcode or enter SKU / product name"
                autoFocus
              />
              <button type="submit" disabled={!editable || !code.trim()}>
                <Search size={17} /> Add item
              </button>
            </div>
          </form>
          {!storeId && (
            <div className="error-box">
              Ask an administrator to assign your account to a store.
            </div>
          )}
          {error && (
            <div className="error-box" role="alert">
              {error}
            </div>
          )}
          {pending && (
            <div className="error-box" role="status">
              {paid
                ? pendingMessage
                : "Retry this bill using the same payment. Do not collect payment again."}
              {!retryPayment &&
                " Enter the original payment details to resume."}
            </div>
          )}
          <div className="cart-head">
            <div>
              <ShoppingCart size={18} />
              <b>Current bill</b>
              <span>{items.length} item(s)</span>
            </div>
            <button
              className="subtle-btn"
              onClick={newBill}
              disabled={!storeId || busy || pending}
            >
              <RefreshCw size={15} /> {sale ? "New bill" : "Retry opening bill"}
            </button>
          </div>
          {items.length ? (
            items.map((item) => (
              <div className="bill-item" key={item.id || item.productId}>
                <div className="product-thumb">
                  <PackageSearch />
                </div>
                <div className="bill-product">
                  <b>{brandLabel(item.productName)}</b>
                  <small>
                    {item.sku || item.barcode || "VillageBasket product"}
                  </small>
                </div>
                <div className="bill-qty">Qty {item.quantity}</div>
                <b>{fmt(item.lineTotal ?? item.netAmountInclusive)}</b>
              </div>
            ))
          ) : (
            <div className="empty-cart">
              <div>
                <ShoppingCart size={26} />
              </div>
              <b>Your bill is empty</b>
              <span>Scan a barcode or search by SKU to add products.</span>
            </div>
          )}
          <div className="bill-total">
            <span>Bill total</span>
            <strong>{fmt(total)}</strong>
          </div>
        </div>
        <aside className="panel payment-panel">
          <div className="panel-head">
            <div>
              <h3>Payment</h3>
              <p>
                {completed
                  ? "Payment recorded"
                  : "Review and complete this sale"}
              </p>
            </div>
          </div>
          <div className="amount-due">
            <small>{completed || pending ? "BILL TOTAL" : "AMOUNT DUE"}</small>
            <strong>{fmt(total)}</strong>
          </div>
          {!completed && (
            <>
              <label>Payment method</label>
              <div className="method-options">
                {["CASH", "UPI", "CARD"].map((m) => (
                  <button
                    key={m}
                    className={method === m ? "method active" : "method"}
                    disabled={busy || Boolean(retryPayment)}
                    onClick={() => setMethod(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {method === "CASH" ? (
                <>
                  <label htmlFor="cash">
                    {paid ? "Original cash received (₹)" : "Cash received (₹)"}
                  </label>
                  <input
                    id="cash"
                    type="number"
                    min={total}
                    step="0.01"
                    value={cash}
                    disabled={busy || Boolean(retryPayment)}
                    onChange={(e) => setCash(e.target.value)}
                    placeholder="Enter amount received"
                  />
                  <div className="change-row">
                    <span>Change due</span>
                    <b>{fmt(Math.max(0, Number(cash || 0) - total))}</b>
                  </div>
                </>
              ) : (
                <>
                  <label htmlFor="reference">{method} reference</label>
                  <input
                    id="reference"
                    value={reference}
                    maxLength={120}
                    disabled={busy || Boolean(retryPayment)}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Enter payment reference"
                  />
                  <p className="field-hint">
                    The POS records the reference. Live gateway verification is
                    separate.
                  </p>
                </>
              )}
              <button
                className="primary-btn full checkout-btn"
                disabled={!canCheckout}
                onClick={checkout}
              >
                {busy
                  ? "Processing..."
                  : pending
                    ? "Retry checkout"
                    : "Complete sale"}{" "}
                <ArrowRight size={17} />
              </button>
            </>
          )}
          <p className="field-hint">
            Inventory is deducted through the existing POS checkout workflow.
          </p>
        </aside>
      </div>
      {receipt && <Receipt receipt={receipt} />}
    </Shell>
  );
}
