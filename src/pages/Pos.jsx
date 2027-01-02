import { Link } from "react-router-dom";
import { useCatalog } from "../api/useCatalog";
import StockGrid from "../components/StockGrid";
import { Plus, Minus, Trash2, Pause, Maximize } from "lucide-react";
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
      <div className="receipt-brand">
        <BrandLogo />
      </div>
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
  const catalog = useCatalog();
  const heldKey = storageKey + "_held";
  const [held, setHeld] = useState(() => {
    try {
      const ids = JSON.parse(sessionStorage.getItem(heldKey));
      return Array.isArray(ids)
        ? ids.filter((n) => Number.isSafeInteger(n) && n > 0)
        : [];
    } catch {
      return [];
    }
  });
  const holdRef = useRef(null),
    clearRef = useRef(null),
    payRef = useRef(null);
  useEffect(() => {
    function keys(e) {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        !["F3", "F7", "F8", "F9"].includes(e.key)
      )
        return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.key === "F3") input.current?.focus();
      else ({ F7: holdRef, F8: clearRef, F9: payRef })[e.key].current?.click();
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);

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
      !window.confirm("Hold this unpaid draft and start another bill?")
    )
      return;
    if (editable) return swapDraft();
    if (sale) sessionStorage.removeItem(storageKey);
    await startNextBill(false);
  }

  async function startNextBill(afterCheckout) {
    setBusy(true);
    setError("");
    try {
      if (completed || afterCheckout) {
        sessionStorage.removeItem(storageKey);
        catalog.refresh();
      }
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

  function activateDraft(next) {
    const ids = held.filter((x) => x !== next.id && x !== sale.id);
    if (items.length) ids.push(sale.id);
    else sessionStorage.setItem(heldKey + "_empty", String(sale.id));
    sessionStorage.setItem(heldKey, JSON.stringify(ids));
    sessionStorage.setItem(storageKey, String(next.id));
    setHeld(ids);
    setSale(next);
    setCode("");
    setCash("");
    setReference("");
    setReceipt(null);
  }
  async function swapDraft(id) {
    if (
      !editable ||
      (!id && !items.length) ||
      (id && (!held.includes(id) || sale.id === id))
    )
      return;
    setBusy(true);
    setError("");
    try {
      // Reuse the empty replacement draft on a subsequent hold, after server validation.
      const spare = !id && Number(sessionStorage.getItem(heldKey + "_empty"));
      if (spare) sessionStorage.removeItem(heldKey + "_empty");
      const next =
        id || spare
          ? await posApi.getSale(id || spare)
          : await posApi.createSale(Number(storeId));
      if (spare && (next.id !== spare || next.items?.length)) throw new Error();
      if (
        !next.id ||
        next.id === sale.id ||
        (id && next.id !== id) ||
        Number(next.storeId) !== Number(storeId) ||
        Number(next.employeeAccountId) !== Number(user.id) ||
        next.transactionStatus !== "DRAFT" ||
        next.paymentStatus === "SUCCESS"
      )
        throw new Error();
      activateDraft(next);
    } catch {
      setError(
        "Unable to verify the new draft for your account and store. Check the current bill.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function edit(itemsToChange, delta) {
    if (!editable) return;
    setBusy(true);
    setError("");
    try {
      for (const item of itemsToChange) {
        const quantity = Number(item.quantity) + delta;
        const next =
          delta && quantity > 0
            ? await posApi.updateItem(sale.id, item.id, { quantity })
            : await posApi.removeItem(sale.id, item.id);
        setSale(next);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "The bill could not be updated. Reload to review the latest quantities.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function add(event) {
    event.preventDefault();
    if (!editable || !code.trim()) return;
    await addProduct();
  }
  async function addProduct(id) {
    if (!editable) return;
    setBusy(true);
    setError("");
    try {
      const lookup = id
        ? { id }
        : await posApi.lookup(Number(storeId), code.trim());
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
      catalog.refresh();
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
    <Shell title="POS Sale" wide>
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
              <p>
                Store counter · {brandLabel(user.storeName) || "Assigned store"}
              </p>
            </div>
            {document.fullscreenEnabled && (
              <button
                className="q-btn"
                aria-label="Toggle fullscreen"
                onClick={() => {
                  const action = document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen();
                  action.catch(() =>
                    setError("Full screen is unavailable in this browser."),
                  );
                }}
              >
                <Maximize size={16} />
              </button>
            )}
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
                placeholder="Scan barcode or search product (F3)"
                aria-label="Scan barcode or search products"
                autoFocus
              />
              <button type="submit" disabled={!editable || !code.trim()}>
                <Search size={17} /> Scan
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
          {catalog.loading ? (
            <p>Loading products…</p>
          ) : catalog.error ? (
            <p role="alert">
              {catalog.error} Barcode entry still works.{" "}
              <button className="q-btn" onClick={catalog.refresh}>
                Retry
              </button>
            </p>
          ) : (
            <StockGrid
              {...catalog}
              query={code}
              add={addProduct}
              storeId={storeId}
              items={items}
              locked={!editable}
            />
          )}
          <div className="vb-bill-tools">
            <button
              ref={holdRef}
              disabled={!editable || !items.length}
              className="q-btn"
              onClick={() => swapDraft()}
            >
              <Pause size={17} />
              Hold bill (F7)
            </button>
            <button
              ref={clearRef}
              disabled={!editable || !items.length}
              className="q-btn"
              onClick={() => {
                if (window.confirm("Remove all items from this draft?"))
                  edit(items, 0);
              }}
            >
              <Trash2 size={17} />
              Clear (F8)
            </button>
            <Link to="/sales" className="q-btn">
              Recent bills
            </Link>
          </div>
          {!!held.length && (
            <div className="vb-bill-tools">
              <strong>Held in this tab</strong>
              {held.map((id) => (
                <button
                  key={id}
                  className="q-btn"
                  disabled={!editable}
                  onClick={() => swapDraft(id)}
                >
                  Resume #{id}
                </button>
              ))}
            </div>
          )}
        </div>
        <aside className="panel payment-panel">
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
                  {catalog.products.find((p) => p.id === item.productId)
                    ?.imageUrl ? (
                    <img
                      src={
                        catalog.products.find((p) => p.id === item.productId)
                          .imageUrl
                      }
                      alt=""
                    />
                  ) : (
                    <PackageSearch />
                  )}
                </div>
                <div className="bill-product">
                  <b>{brandLabel(item.productName)}</b>
                  <small>
                    {item.sku || item.barcode || "VillageBasket product"}
                  </small>
                  <div className="vb-bill-qty">
                    <button
                      aria-label={"Decrease " + brandLabel(item.productName)}
                      disabled={!editable}
                      onClick={() => edit([item], -1)}
                    >
                      <Minus size={14} />
                    </button>
                    {item.quantity}
                    <button
                      aria-label={"Increase " + brandLabel(item.productName)}
                      disabled={!editable}
                      onClick={() => edit([item], 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <b>{fmt(item.lineTotal ?? item.netAmountInclusive)}</b>
                <button
                  aria-label={"Remove " + brandLabel(item.productName)}
                  disabled={!editable}
                  className="vb-remove"
                  onClick={() => edit([item], 0)}
                >
                  <Trash2 size={16} />
                </button>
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
          {items.length > 0 && (
            <div className="vb-totals">
              <div>
                Subtotal<b>{fmt(sale.subtotal)}</b>
              </div>
              <div>
                Discount
                <b>
                  {sale.discountAmount > 0 ? "−" : ""}
                  {fmt(sale.discountAmount)}
                </b>
              </div>
              <div>
                GST included<b>{fmt(sale.taxAmount)}</b>
              </div>
            </div>
          )}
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
                ref={payRef}
                disabled={!canCheckout}
                onClick={checkout}
              >
                {busy
                  ? "Processing..."
                  : pending
                    ? "Retry checkout"
                    : "Pay & Complete (F9)"}{" "}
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
