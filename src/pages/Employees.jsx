import { brandLabel } from "../brand";
import { useEffect, useMemo, useState } from "react";
import { useCreateDialog } from "./useCreateDialog";

import {
  Plus,
  RefreshCw,
  Users,
  Search,
  Store,
  ShieldCheck,
  BriefcaseBusiness,
  UserCheck,
  MapPin,
} from "lucide-react";

import Shell from "../components/Shell";
import { storeApi } from "../api/client";

const blank = {
  name: "",
  email: "",
  temporaryPassword: "",
  designation: "CASHIER",
};

const pretty = (value) => String(value || "OTHER").replaceAll("_", " ");

export default function Employees() {
  const [rows, setRows] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [show, setShow] = useCreateDialog();
  const [form, setForm] = useState(blank);
  const [storeId, setStoreId] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [storeFilter, setStoreFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");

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
        const [employeeData, storeData] = await Promise.all([
          storeApi.listEmployees(),
          storeApi.list(),
        ]);

        if (!active) return;
        const employeeRows = Array.isArray(employeeData) ? employeeData : [];

        const storeRows = Array.isArray(storeData) ? storeData : [];

        setRows(employeeRows);
        setStores(storeRows);

        setStoreId((current) => {
          if (storeRows.some((store) => String(store.id) === current)) return current;
          return storeRows.length ? String(storeRows[0].id) : "";
        });
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Unable to load employees or stores. Check ADMIN authorization.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchData();
    return () => { active = false; };
  }, [revision]);

  async function submit(e) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      await storeApi.createEmployee(Number(storeId), form);

      setShow(false);
      setForm(blank);

      load();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Employee creation failed. Check the designation and account details.",
      );
    } finally {
      setSaving(false);
    }
  }

  const summary = useMemo(
    () => ({
      total: rows.length,

      active: rows.filter(
        (x) => String(x.employmentStatus).toUpperCase() === "ACTIVE",
      ).length,

      stores: new Set(rows.map((x) => x.storeId).filter((x) => x != null)).size,

      designations: new Set(rows.map((x) => x.designation).filter(Boolean))
        .size,
    }),
    [rows],
  );

  const storeGroups = useMemo(() => {
    const groups = new Map();

    rows.forEach((employee) => {
      const key =
        employee.storeId == null ? "central" : String(employee.storeId);

      if (!groups.has(key)) {
        groups.set(key, {
          id: key,
          name: brandLabel(employee.storeName) || "Central / Unassigned",
          code: employee.storeCode || "—",
          employees: [],
        });
      }

      groups.get(key).employees.push(employee);
    });

    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const roleGroups = useMemo(() => {
    const groups = new Map();

    rows.forEach((employee) => {
      const key = employee.designation || "OTHER";

      groups.set(key, (groups.get(key) || 0) + 1);
    });

    return [...groups.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const filtered = rows.filter((employee) => {
    const text = `
      ${employee.employeeCode}
      ${employee.employeeAccountId}
      ${brandLabel(employee.storeName)}
      ${employee.storeCode}
      ${employee.designation}
      ${employee.employmentStatus}
    `.toLowerCase();

    return (
      text.includes(query.toLowerCase()) &&
      (storeFilter === "ALL" ||
        String(employee.storeId ?? "central") === storeFilter) &&
      (roleFilter === "ALL" || employee.designation === roleFilter)
    );
  });

  return (
    <Shell
      title="Employee management"
      subtitle="View the VillageBasket workforce by store, designation and employment status."
    >
      <div className="employee-summary-grid">
        <div className="summary-card">
          <div className="summary-top">
            <span>Total employees</span>
            <i className="summary-icon blue">
              <Users />
            </i>
          </div>

          <strong>{loading ? "—" : summary.total}</strong>
          <small>All employee profiles</small>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span>Active employees</span>
            <i className="summary-icon green">
              <UserCheck />
            </i>
          </div>

          <strong>{loading ? "—" : summary.active}</strong>
          <small>Active employment profiles</small>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span>Stores with employees</span>
            <i className="summary-icon pink">
              <Store />
            </i>
          </div>

          <strong>{loading ? "—" : summary.stores}</strong>
          <small>Including assigned store locations</small>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <span>Designations</span>
            <i className="summary-icon orange">
              <BriefcaseBusiness />
            </i>
          </div>

          <strong>{loading ? "—" : summary.designations}</strong>
          <small>Distinct employee designations</small>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="employee-breakdown-grid">
        <section className="panel breakdown-panel">
          <div className="breakdown-heading">
            <div>
              <h3>Employees by store</h3>
              <p>Workforce distribution across locations</p>
            </div>

            <Store size={18} />
          </div>

          {loading ? (
            <div className="breakdown-empty">Loading store distribution...</div>
          ) : (
            storeGroups.map((group) => (
              <div className="distribution-row" key={group.id}>
                <div className="distribution-icon">
                  <MapPin size={16} />
                </div>

                <div className="distribution-main">
                  <b>{group.name}</b>

                  <small>
                    {group.code} · {group.employees.length} employee
                    {group.employees.length === 1 ? "" : "s"}
                  </small>

                  <div className="distribution-track">
                    <span
                      style={{
                        width: `${
                          summary.total
                            ? (group.employees.length / summary.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <strong>{group.employees.length}</strong>
              </div>
            ))
          )}

          {!loading && !storeGroups.length && (
            <div className="breakdown-empty">
              No employee profiles available.
            </div>
          )}
        </section>

        <section className="panel breakdown-panel">
          <div className="breakdown-heading">
            <div>
              <h3>Employees by designation</h3>
              <p>Role and position distribution</p>
            </div>

            <ShieldCheck size={18} />
          </div>

          {loading ? (
            <div className="breakdown-empty">
              Loading designation distribution...
            </div>
          ) : (
            roleGroups.map(([role, count]) => (
              <div className="distribution-row" key={role}>
                <div className="distribution-icon role">
                  <BriefcaseBusiness size={16} />
                </div>

                <div className="distribution-main">
                  <b>{pretty(role)}</b>

                  <small>
                    {count} employee{count === 1 ? "" : "s"}
                  </small>

                  <div className="distribution-track pink-track">
                    <span
                      style={{
                        width: `${
                          summary.total ? (count / summary.total) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <strong>{count}</strong>
              </div>
            ))
          )}

          {!loading && !roleGroups.length && (
            <div className="breakdown-empty">
              No designation data available.
            </div>
          )}
        </section>
      </div>

      <div className="employee-list-heading">
        <div>
          <h2>Employee directory</h2>
          <p>Filter the workforce by assigned store and designation.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => setShow(true)}
          disabled={!stores.length}
        >
          <Plus size={16} />
          Add employee
        </button>
      </div>

      <div className="employee-filter-bar">
        <div className="management-search">
          <Search size={16} />

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search employee, store or code..."
          />
        </div>

        <label>
          Store
          <select
            value={storeFilter}
            onChange={(e) => setStoreFilter(e.target.value)}
          >
            <option value="ALL">All stores</option>
            <option value="central">Central / Unassigned</option>

            {stores.map((store) => (
              <option key={store.id} value={String(store.id)}>
                {brandLabel(store.storeName)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Designation
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="ALL">All designations</option>

            {[...new Set(rows.map((x) => x.designation).filter(Boolean))]
              .sort()
              .map((role) => (
                <option key={role} value={role}>
                  {pretty(role)}
                </option>
              ))}
          </select>
        </label>

        <button className="subtle-btn" onClick={load}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="panel table-panel">
        <div className="panel-head">
          <div>
            <h3>VillageBasket employees</h3>
            <p>
              {filtered.length} of {rows.length} employee profiles
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee code</th>
                <th>Account ID</th>
                <th>Store</th>
                <th>Designation</th>
                <th>Employment status</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <b>{employee.employeeCode || "—"}</b>
                  </td>

                  <td>{employee.employeeAccountId ?? "—"}</td>

                  <td>{brandLabel(employee.storeName) || "Central / Unassigned"}</td>

                  <td>
                    <span className="designation-chip">
                      {pretty(employee.designation)}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`status-chip ${
                        String(employee.employmentStatus).toLowerCase() ===
                        "active"
                          ? "active"
                          : "inactive"
                      }`}
                    >
                      {employee.employmentStatus || "Unknown"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filtered.length && (
            <div className="table-empty">
              <Users />
              <b>No employee profiles match these filters</b>
            </div>
          )}
        </div>
      </div>

      {show && (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={submit}>
            <div className="modal-head">
              <div>
                <h2>Create employee</h2>
                <p>
                  Store Service provisions the Employee Auth account and
                  employee profile.
                </p>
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
              <label className="span-two">
                Assigned store
                <select
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  required
                >
                  {stores.map((store) => (
                    <option key={store.id} value={store.id}>
                      {brandLabel(store.storeName)} ({store.storeCode})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Employee name
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Work email
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      email: e.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Temporary password
                <input
                  type="password"
                  minLength={8}
                  required
                  value={form.temporaryPassword}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      temporaryPassword: e.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Designation
                <select
                  value={form.designation}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      designation: e.target.value,
                    }))
                  }
                >
                  <option value="STORE_MANAGER">STORE_MANAGER</option>

                  <option value="CASHIER">CASHIER</option>

                  <option value="STOCK_CLERK">STOCK_CLERK</option>

                  <option value="OTHER">OTHER</option>
                </select>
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
                {saving ? "Creating..." : "Create employee"}
              </button>
            </div>
          </form>
        </div>
      )}
    </Shell>
  );
}
