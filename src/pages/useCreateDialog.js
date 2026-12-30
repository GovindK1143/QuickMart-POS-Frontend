import { useSearchParams } from "react-router-dom";

// The sidebar links and the page buttons share a single source of truth.
export function useCreateDialog() {
  const [params, setParams] = useSearchParams();

  function setOpen(open) {
    const next = new URLSearchParams(params);
    if (open) next.set("create", "1");
    else next.delete("create");
    setParams(next, { replace: true });
  }

  return [params.get("create") === "1", setOpen];
}
