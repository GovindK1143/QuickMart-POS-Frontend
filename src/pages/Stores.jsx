import { brandLabel } from "../brand";
import { useEffect, useMemo, useState } from "react";
import { useCreateDialog } from "./useCreateDialog";

import {
  Plus,
  RefreshCw,
  Store,
  MapPin,
  Search,
  CheckCircle2,
  Globe2,
  PauseCircle,
  Building2,
} from "lucide-react";

import Shell from "../components/Shell";
import { storeApi } from "../api/client";

const empty = {
  storeCode: "",
  storeName: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "Andhra Pradesh",
  pincode: "",
  contactNumber: "",
  maxDeliveryRadiusKm: "5",
  onlineFulfillmentEnabled: false,
  timezone: "Asia/Kolkata",
  gstin: "",
};

export default function Stores() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [show, setShow] = useCreateDialog();
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");

  const [revision, setRevision] = useState(0);

  function load() {
    setLoading(true);
    setError("");
    setRevision((current) => current + 1);
  }

  useEffect(() => {
    let active = true;
    async function fetchData() {
      try {
        const data = await storeApi.list();
        if (!active) return;
        setRows(Array.isArray(data) ? data : []);
      } catch (e) {
        if (!active) return;
        setError(
          e.response?.data?.message ||
            "Unable to load stores. Check ADMIN authorization and Store Service.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchData();
    return () => { active = false; };
  }, [revision]);

  function change(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function submit(e) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      await storeApi.create({
        ...form,
        maxDeliveryRadiusKm: Number(form.maxDeliveryRadiusKm),
      });

      setShow(false);
      setForm(empty);

      load();
    } catch (e) {
      setError(
        e.response?.data?.message ||
          "Store creation failed. Verify the required fields.",
      );
    } finally {
      setSaving(false);
    }
  }

  const counts = useMemo(
    () => ({
      total: rows.length,

      active: rows.filter((x) => String(x.status).toUpperCase() === "ACTIVE")
        .length,

      inactive: rows.filter(
        (x) => String(x.status).toUpperCase() === "INACTIVE",
      ).length,

      online: rows.filter((x) => x.onlineFulfillmentEnabled).length,
    }),
    [rows],
  );

  const filtered = rows.filter((x) =>
    `${x.storeCode} ${brandLabel(x.storeName)} ${x.city} ${x.state}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <Shell
      title="Store network"
      subtitle="Create and oversee VillageBasket store locations from central operations."
    >
      <div className="store-summary-grid">
        <div className="summary-card">
          <div className="summary-top">
            <span>Total stores</span>
            <i className="summary-icon blue">
              <Store />
            </i>
          </div>

          <strong>{loading ? "—" : counts.total}</strong>
          <small>Registered VillageBasket locations</small>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span>Active stores</span>
            <i className="summary-icon green">
              <CheckCircle2 />
            </i>
          </div>

          <strong>{loading ? "—" : counts.active}</strong>
          <small>Currently marked active</small>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span>Inactive stores</span>
            <i className="summary-icon orange">
              <PauseCircle />
            </i>
          </div>

          <strong>{loading ? "—" : counts.inactive}</strong>
          <small>Not currently active</small>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span>Online fulfilment</span>
            <i className="summary-icon pink">
              <Globe2 />
            </i>
          </div>

          <strong>{loading ? "—" : counts.online}</strong>
          <small>Stores enabled for online orders</small>
        </div>
      </div>

      <div className="management-toolbar">
        <div className="management-search">
          <Search size={16} />

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stores..."
          />
        </div>

        <button className="subtle-btn" onClick={load}>
          <RefreshCw size={15} />
          Refresh
        </button>

        <button className="primary-btn" onClick={() => setShow(true)}>
          <Plus size={16} />
          Add store
        </button>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="section-heading">
        <div>
          <h2>All store locations</h2>

          <p>
            {loading
              ? "Loading store records..."
              : `${filtered.length} of ${rows.length} stores displayed`}
          </p>
        </div>

        <span className="section-count">
          <Building2 size={14} />
          {counts.total} total
        </span>
      </div>

      {loading ? (
        <div className="panel feature-placeholder">
          Loading store network...
        </div>
      ) : (
        <div className="management-grid">
          {filtered.map((store) => (
            <div className="panel store-card" key={store.id}>
              <div className="store-card-top">
                <div className="panel-icon">
                  <Store />
                </div>

                <span
                  className={`status-chip ${
                    String(store.status).toLowerCase() === "active"
                      ? "active"
                      : "inactive"
                  }`}
                >
                  {store.status || "Unknown"}
                </span>
              </div>

              <h3>{brandLabel(store.storeName)}</h3>

              <b className="store-code">{store.storeCode}</b>

              <p>
                <MapPin size={14} />
                {[store.addressLine1, store.city, store.state, store.pincode]
                  .filter(Boolean)
                  .join(", ")}
              </p>

              <div className="store-card-foot">
                <span>
                  {store.onlineFulfillmentEnabled
                    ? "Online fulfilment enabled"
                    : "Online fulfilment disabled"}
                </span>

                <b>{store.contactNumber || "No contact"}</b>
              </div>
            </div>
          ))}

          {!filtered.length && (
            <div className="panel feature-placeholder">
              <Store />
              <h3>No stores found</h3>
              <p>
                {query
                  ? "Try another search."
                  : "Create the first store to begin."}
              </p>
            </div>
          )}
        </div>
      )}

      {show && (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={submit}>
            <div className="modal-head">
              <div>
                <h2>Add VillageBasket store</h2>
                <p>Store information and fulfilment settings</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShow(false)}
              >
                ×
              </button>
            </div>

            <div className="form-grid">
              {[
                ["storeCode", "Store code"],
                ["storeName", "Store name"],
                ["addressLine1", "Address line 1"],
                ["addressLine2", "Address line 2"],
                ["city", "City"],
                ["state", "State"],
                ["pincode", "PIN code"],
                ["contactNumber", "Contact number"],
                ["maxDeliveryRadiusKm", "Delivery radius (km)"],
                ["gstin", "GSTIN"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className={key.startsWith("address") ? "span-two" : ""}
                >
                  {label}

                  <input
                    required={[
                      "storeCode",
                      "storeName",
                      "addressLine1",
                      "city",
                      "state",
                      "pincode",
                      "maxDeliveryRadiusKm",
                    ].includes(key)}
                    value={form[key]}
                    onChange={(e) => change(key, e.target.value)}
                  />
                </label>
              ))}

              <label className="check-field span-two">
                <input
                  type="checkbox"
                  checked={form.onlineFulfillmentEnabled}
                  onChange={(e) =>
                    change("onlineFulfillmentEnabled", e.target.checked)
                  }
                />
                Enable online fulfilment for this store
              </label>
            </div>

            {error && <div className="error-box">{error}</div>}

            <div className="modal-actions">
              <button
                type="button"
                className="subtle-btn"
                onClick={() => setShow(false)}
              >
                Cancel
              </button>

              <button className="primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Create store"}
              </button>
            </div>
          </form>
        </div>
      )}
    </Shell>
  );
}
