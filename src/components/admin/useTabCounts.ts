import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { staff } from "@/lib/staff/client";

/** One tab of a list: the read that counts it (its answer's `total`) and whether it is the one on screen. */
export type CountedTab = { key: string; path: string; current: boolean };

/**
 * The counts on a list's tabs. The list itself comes first: the tab on screen takes the list's own total (`listed`,
 * undefined while the list loads), and only then are the other tabs counted, so they never slow the rows down.
 * `scope` is the list's query key, so a save that refreshes the list refreshes its counts.
 */
export function useTabCounts(scope: string[], tabs: CountedTab[], listed: number | undefined) {
  const client = useQueryClient();
  const keyOf = (path: string) => ["staff", ...scope, "count", path];
  const current = tabs.find((t) => t.current)?.path;
  const scopeKey = scope.join("/");
  useEffect(() => {
    if (current !== undefined && listed !== undefined) client.setQueryData(["staff", ...scopeKey.split("/"), "count", current], listed);
  }, [client, scopeKey, current, listed]);
  const counts = useQueries({
    queries: tabs.map((t) => ({
      queryKey: keyOf(t.path),
      staleTime: 60_000,
      enabled: listed !== undefined && !t.current,
      queryFn: () => staff<{ total: number }>(t.path).then((answer) => answer.total),
    })),
  });
  return tabs.map((t, i) => {
    const count = t.current && listed !== undefined ? listed : counts[i].data;
    return { count, counting: count === undefined && !counts[i].isError };
  });
}
