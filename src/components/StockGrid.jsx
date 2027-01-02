import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Package, RefreshCw } from "lucide-react";
import { brandLabel } from "../brand";
import { money } from "../dashboard/format";
import client from "../api/client";

const PAGE_SIZE = 9;
function Product({ product, storeId, add, locked, inBill }) {
  const [row, setRow] = useState(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    client
      .get("/pos/products/stock/" + product.id, {
        params: { storeId },
        signal: c.signal,
        timeout: 10000,
      })
      .then(({ data }) => {
        if (c.signal.aborted) return;
        const { inventory, product: current } = data;
        if (
          Number(inventory?.storeId) !== Number(storeId) ||
          Number(current?.id) !== Number(product.id) ||
          Number(inventory?.productId) !== Number(product.id) ||
          inventory.availableQuantity == null
        )
          throw new Error();
        setRow(data);
      })
      .catch(() => {
        if (!c.signal.aborted) setRow({ failed: true });
      });
    return () => c.abort();
  }, [product.id, storeId]);
  const p = row?.product || product;
  const stock = Number(row?.inventory?.availableQuantity || 0);
  return (
    <article>
      {p.imageUrl && !broken ? (
        <img
          src={p.imageUrl}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <Package />
      )}
      <strong>
        {brandLabel(p.name)} {p.unit && "(" + p.unit + ")"}
      </strong>
      <div>
        <b>{money(p.sellingPrice)}</b>
        {p.mrp > p.sellingPrice && <del>{money(p.mrp)}</del>}
      </div>
      <small>
        {!row
          ? "Checking…"
          : row.failed
            ? "Stock unavailable"
            : stock > 0
              ? stock + " in stock"
              : "Out of stock"}
      </small>
      {add && (
        <button
          type="button"
          disabled={locked || stock - inBill < 1}
          onClick={() => add(p.id)}
        >
          {stock > 0 && stock - inBill < 1 ? "Limit reached" : "Add"}
        </button>
      )}
    </article>
  );
}
export default function StockGrid({
  storeId,
  products,
  query = "",
  add,
  locked,
  items = [],
  refresh,
  version,
}) {
  const [category, change] = useState("");
  const [offset, setOffset] = useState(0);
  const categories = [
    ...new Set(products.map((p) => p.category).filter(Boolean)),
  ];
  const term = query.toLowerCase().trim();
  const filtered = products.filter(
    (p) =>
      (!category || p.category === category) &&
      [brandLabel(p.name), p.category, p.barcode, p.sku, brandLabel(p.brand)]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
  const page = offset >= filtered.length ? 0 : offset;
  return (
    <>
      <div className="vb-cats">
        {[null, ...categories].map((c) => (
          <button
            type="button"
            key={c || ""}
            aria-pressed={category === (c || "")}
            onClick={() => {
              change(c || "");
              setOffset(0);
            }}
          >
            {c || "All"}
          </button>
        ))}
      </div>
      <div className="vb-stock-grid">
        {filtered.slice(page, page + PAGE_SIZE).map((p) => (
          <Product
            key={[storeId, version, p.id].join("-")}
            product={p}
            storeId={storeId}
            add={add}
            locked={locked}
            inBill={items
              .filter((i) => i.productId === p.id)
              .reduce((n, i) => n + Number(i.quantity), 0)}
          />
        ))}
      </div>
      {!filtered.length && (
        <p className="q-empty">
          No matching products. Try another category or search.
        </p>
      )}
      <div className="vb-pages">
        <button
          type="button"
          onClick={refresh}
          aria-label="Refresh products and stock"
        >
          <RefreshCw size={15} />
        </button>
        <span>
          {filtered.length ? page + 1 : 0}–
          {Math.min(filtered.length, page + PAGE_SIZE)} of {filtered.length}
        </span>
        <button
          type="button"
          disabled={!page}
          onClick={() => setOffset(page - PAGE_SIZE)}
          aria-label="Previous page"
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          disabled={page + PAGE_SIZE >= filtered.length}
          onClick={() => setOffset(page + PAGE_SIZE)}
          aria-label="Next page"
        >
          <ChevronRight />
        </button>
      </div>
    </>
  );
}
