import axios from "axios";
import { useState, useEffect } from "react";
import client from "./client";

// Do not forward an employee credential to the public catalogue.
export function useCatalog() {
  const [version, bump] = useState(0);
  const [state, set] = useState({ loading: true, products: [] });
  useEffect(() => {
    const c = new AbortController();
    axios
      .get("/products/all", {
        baseURL: client.defaults.baseURL,
        signal: c.signal,
        timeout: 12000,
      })
      .then(({ data }) => {
        const products = [data, data?.data, data?.content, data?.products].find(
          Array.isArray,
        );
        if (!products) throw new Error();
        if (!c.signal.aborted)
          set({
            products: products.filter((p) => p?.id && p.active !== false),
          });
      })
      .catch(() => {
        if (!c.signal.aborted)
          set({ products: [], error: "Product catalogue unavailable." });
      });
    return () => c.abort();
  }, [version]);
  return { ...state, version, refresh: () => bump((v) => v + 1) };
}
