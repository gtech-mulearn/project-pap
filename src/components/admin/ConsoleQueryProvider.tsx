"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { StaffError } from "@/lib/staff/client";

/** Only a lost connection or a server failure is worth asking again: a refusal (4xx) shows its message at once. */
export const retryRead = (count: number, error: unknown) => count < 2 && !(error instanceof StaffError && error.status >= 400 && error.status < 500);

/**
 * The console's own TanStack Query client. An answer is reused for 30 seconds, so going back to a list is instant, and
 * coming back to the browser tab does not reload everything. A save marks every answer old (invalidateQueries), so what
 * someone just changed is always read again.
 */
export function ConsoleQueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, gcTime: 15 * 60_000, refetchOnWindowFocus: false, retry: retryRead } } }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
