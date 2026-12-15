import type { ReactNode } from "react";
import type { PromiseStatus } from "@/lib/api/types";
import type { Lang } from "@/lib/i18n";

export type LiveTagProps = {
  children: ReactNode;
  className?: string;
};

export type PartyChipProps = {
  /** Party short name as the record gives it (IUML, CPI(M), …). */
  party: string;
  className?: string;
};

export type RecordStatusBadgeProps = {
  lang: Lang;
  status: PromiseStatus;
  className?: string;
};
