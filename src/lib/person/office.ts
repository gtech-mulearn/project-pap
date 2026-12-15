import type { LocalHead, Office } from "@/lib/routes";

export const LOCAL_HEADS: readonly LocalHead[] = ["mayor", "chairperson", "president"];

export function isLocalHead(value: string): value is LocalHead {
  return (LOCAL_HEADS as readonly string[]).includes(value);
}

export function isOffice(value: string): value is Office {
  return value === "mla" || value === "mp" || isLocalHead(value);
}
