export const money = (value = 0) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number(value) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
export const stamp = (value, utc = false) =>
  value
    ? new Date(
        String(value).replace(" ", "T") +
          (/Z$|[+-][0-9]{2}:[0-9]{2}$/.test(String(value))
            ? ""
            : utc
              ? "Z"
              : "+05:30"),
      ).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export const storeName = (stores, id) =>
  stores?.find((s) => Number(s.id) === Number(id))?.store_name ||
  (id ? "Store " + id : "Unallocated");
export const employeeName = (people, id) =>
  people?.find((p) => Number(p.id) === Number(id))?.name ||
  (id ? "Account " + id : "Unassigned");
export const labels = {
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  WALLET: "Wallet",
  NET_BANKING: "Net banking",
  UNKNOWN: "Unknown",
  POS: "In store",
  ONLINE: "Online",
};
export const methods = [
  "CASH",
  "UPI",
  "CARD",
  "NET_BANKING",
  "WALLET",
  "UNKNOWN",
];
export const colors = [
  "#123eaa",
  "#e91e8c",
  "#10a783",
  "#ffb547",
  "#7557ce",
  "#90a1ba",
];
export const low = (s) =>
  s.available_quantity <= Number(s.low_stock_threshold || 0);
