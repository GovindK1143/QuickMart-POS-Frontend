import { brandLabel } from "../brand";
import { strToU8, zipSync } from "fflate";
import { employeeName, storeName, stamp, labels } from "./format";

export function reportRows({ sales, shifts, people, stores }, filters, user) {
  const t = sales.total;
  const groups = (group, name) =>
    Object.entries(group).map(([key, x]) => [
      name(key),
      x.count,
      x.gross,
      x.collected,
      x.refunded,
      x.net,
    ]);
  const head = [
    "Group",
    "Orders",
    "Gross",
    "Collected",
    "Refunds",
    "Net sales",
  ];
  const scope = [
    brandLabel(user.storeName) ||
      (filters.storeId ? storeName(stores, filters.storeId) : "All stores"),
    user.role === "STORE_EMPLOYEE"
      ? brandLabel(user.name)
      : filters.employeeId
        ? employeeName(people, filters.employeeId)
        : "All employees",
    labels[filters.channel] || "All channels",
    labels[filters.method] || "All methods",
  ];
  return [
    ["VillageBasket.", filters.from, filters.to, "IST"],
    scope,
    [],
    head,
    ["Total", t.count, t.gross, t.collected, t.refunded, t.net],
    ...groups(sales.channels, (k) => labels[k]),
    ...groups(sales.methods, (k) => labels[k]),
    [
      "Payments awaiting completion",
      sales.pendingCount,
      sales.awaitingCompletion,
    ],
    [],
    ["Period", ...head.slice(1)],
    ...groups(sales.trend, (k) => (k.length === 2 ? k + ":00" : k)),
    [],
    ["Store", ...head.slice(1)],
    ...groups(sales.stores, (k) => brandLabel(user.storeName) || storeName(stores, k)),
    [],
    ["Employee", ...head.slice(1)],
    ...groups(sales.employees, (k) =>
      user.role === "STORE_EMPLOYEE" ? brandLabel(user.name) : employeeName(people, k),
    ),
    [],
    [
      "Shift",
      "Store",
      "Cashier",
      "Opened",
      "Closed",
      "Opening",
      "Cash",
      "UPI",
      "Card",
      "In/out",
      "Refund",
      "Expected",
      "Counted",
      "Variance",
    ],
    ...shifts.map((s) => [
      s.id,
      s.store_id,
      s.account_id,
      stamp(s.opened_at, true),
      stamp(s.closed_at, true),
      s.opening,
      s.cash,
      s.upi,
      s.card,
      s.moved,
      s.refunded,
      s.expected,
      s.counted,
      s.counted == null ? "" : +(s.counted - s.expected).toFixed(2),
    ]),
    [],
    [
      "Order",
      "Channel",
      "Store",
      "Cashier",
      "Method",
      "Status",
      "Total",
      "Payment",
      "Paid",
      "Completed",
      "Refund",
      "Confirmed",
      "Refund ref",
    ],
    ...sales.entries.map((s) => [
      s.number,
      s.channel,
      s.store,
      s.employee,
      s.method,
      s.status,
      s.amount,
      s.payment,
      s.paid,
      s.completed,
      s.refund,
      s.refundAt,
      s.confirmation,
    ]),
  ];
}
const escape = (value) =>
  [...String(value ?? "")]
    .filter((c) => c.charCodeAt(0) >= 32)
    .join("")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export function workbook(rows) {
  const files = {};
  const add = (name, xml) => {
    files[name] = strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + xml,
    );
  };
  const ns = "http://schemas.openxmlformats.org/",
    rel = ns + "officeDocument/2006/relationships",
    sheet = ns + "spreadsheetml/2006/main";
  add(
    "[Content_Types].xml",
    `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  );
  const link = (type, path) =>
    `<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${path}"/></Relationships>`;
  add("_rels/.rels", link("officeDocument", "xl/workbook.xml"));
  add("xl/_rels/workbook.xml.rels", link("worksheet", "worksheets/sheet1.xml"));
  add(
    "xl/workbook.xml",
    `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="VillageBasket" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  );
  const cells = rows
    .map(
      (row, i) =>
        `<row r="${i + 1}">${row.map((v) => (typeof v === "number" ? `<c><v>${v}</v></c>` : `<c t="inlineStr"><is><t>${escape(v)}</t></is></c>`)).join("")}</row>`,
    )
    .join("");
  add(
    "xl/worksheets/sheet1.xml",
    `<worksheet xmlns="${sheet}"><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="14" width="23" customWidth="1"/></cols><sheetData>${cells}</sheetData></worksheet>`,
  );
  return zipSync(files);
}
export function download(data, filter, user) {
  const el = document.createElement("a");
  el.href = URL.createObjectURL(
    new Blob([workbook(reportRows(data, filter, user))], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  el.download = "VillageBasket-" + filter.from + "-" + filter.to + ".xlsx";
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 5000);
}
