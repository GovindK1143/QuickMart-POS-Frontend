import { useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useCatalog } from "../api/useCatalog";
import StockGrid from "../components/StockGrid";
import Shell from "../components/Shell";
import { brandLabel } from "../brand";
export default function Products() {
  const { user } = useAuth();
  const catalog = useCatalog();
  const [query, setQuery] = useState("");
  return (
    <Shell title="Products & stock" subtitle={brandLabel(user.storeName)}>
      <section className="q-box">
        <div className="q-filters">
          <input
            type="search"
            aria-label="Search products"
            placeholder="Name, SKU or barcode"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {catalog.loading ? (
          <p>Loading products…</p>
        ) : catalog.error ? (
          <p role="alert">
            {catalog.error}{" "}
            <button className="q-btn" onClick={catalog.refresh}>
              Retry
            </button>
          </p>
        ) : (
          <StockGrid {...catalog} storeId={user.storeId} query={query} />
        )}
      </section>
    </Shell>
  );
}
