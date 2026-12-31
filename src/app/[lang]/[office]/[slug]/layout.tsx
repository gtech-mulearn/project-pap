import type { ReactNode } from "react";
import { QueryProvider } from "@/components/providers";

/** A person's page and its tabs read their data in the browser too. */
export default function PersonLayout({ children }: { children: ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
