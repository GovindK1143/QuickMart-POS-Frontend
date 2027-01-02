import { brandLabel } from "../brand";
import { useEffect, useState, useCallback } from "react";
import client from "../api/client";

export function localDay() {
  return new Date(Date.now() + 19800000).toISOString().slice(0, 10);
}
export function offsetDay(day, delta) {
  return new Date(Date.parse(day) + delta * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function range(period, today = localDay()) {
  let from = today,
    to = today;
  if (period === "Last 7 days") from = offsetDay(today, -6);
  if (period === "Last 30 days") from = offsetDay(today, -29);
  if (period === "Yesterday") from = to = offsetDay(today, -1);
  if (period === "This week")
    from = offsetDay(today, -((new Date(today).getUTCDay() + 6) % 7));
  if (period === "This month") from = today.slice(0, 8) + "01";
  if (period === "Last month") {
    to = offsetDay(today.slice(0, 8) + "01", -1);
    from = to.slice(0, 8) + "01";
  }
  return { period, from, to };
}
export function useReport(filters) {
  const [state, set] = useState({}),
    [live, setLive] = useState(false),
    [version, bump] = useState(0);
  const reload = useCallback(() => bump((i) => i + 1), []);
  const params = new URLSearchParams(
    Object.entries(filters).filter(([k, v]) => k !== "period" && v),
  ).toString();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer, reader;
    async function connect() {
      try {
        const stream = await fetch(
          client.defaults.baseURL.replace(/\/$/, "") + "/pos/dashboard/events",
          {
            signal,
            headers: {
              Accept: "text/event-stream",
              Authorization:
                "Bearer " + sessionStorage.getItem("qm_employee_access_token"),
            },
          },
        );
        if (!stream.ok || !stream.body) throw new Error();
        reader = stream.body.getReader();
        let pending = "";
        const decoder = new TextDecoder();
        while (!signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          setLive(true);
          pending += decoder.decode(value, { stream: true });
          const lines = pending.split("\n");
          pending = lines.pop();
          if (lines.some((s) => /^data:\s*(ready|refresh)/.test(s))) reload();
        }
      } catch {
        /* A REST snapshot also runs independently when streaming is interrupted. */
      }
      if (!signal.aborted) {
        setLive(false);
        timer = setTimeout(connect, 10000);
      }
    }
    connect();
    const poll = setInterval(reload, 25000);
    window.addEventListener("focus", reload);
    return () => {
      controller.abort();
      clearTimeout(timer);
      clearInterval(poll);
      window.removeEventListener("focus", reload);
    };
  }, [reload]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        client
          .get("/pos/dashboard?" + params, {
            signal: controller.signal,
            timeout: 20000,
          })
          .then(({ data }) => {
            if (controller.signal.aborted) return;
            const labels = (rows) =>
              rows?.map((row) => ({ ...row, name: brandLabel(row.name) }));
            set({
              params,
              data: {
                ...data,
                stores: data.stores?.map((s) => ({
                  ...s,
                  store_name: brandLabel(s.store_name),
                })),
                people: labels(data.people),
                customers: labels(data.customers),
                stock: labels(data.stock),
              },
            });
          })
          .catch((e) => {
            if (!controller.signal.aborted)
              set({
                params,
                error:
                  e.response?.data?.message ||
                  "Cannot load the dashboard. Check the dates, connection and store assignment.",
              });
          }),
      100,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [params, version]);
  return { ...(state.params === params ? state : {}), live, reload };
}
