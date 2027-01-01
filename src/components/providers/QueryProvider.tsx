"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import type { QueryProviderProps } from "./providers.types";

let tabClient: QueryClient | undefined;

/**
 * One TanStack Query client per browser tab, and one per page on the server. Put it around the parts that read data
 * in the browser, not in the layout: a page without them does not load the library (#239).
 */
export function QueryProvider({ children }: QueryProviderProps) {
  const [client] = useState(() => (typeof window === "undefined" ? new QueryClient() : (tabClient ??= new QueryClient())));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
