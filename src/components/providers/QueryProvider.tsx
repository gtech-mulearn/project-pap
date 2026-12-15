"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import type { QueryProviderProps } from "./providers.types";

/** One TanStack Query client per browser tab. */
export function QueryProvider({ children }: QueryProviderProps) {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
