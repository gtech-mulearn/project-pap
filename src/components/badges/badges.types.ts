import type { ReactNode } from "react";
import type { PromiseStatus } from "@/lib/api/types";
import type { PartyRef } from "@/data/parties";
import type { Lang } from "@/lib/i18n";

export type LiveTagProps = {
  children: ReactNode;
  className?: string;
};

export type PartyChipProps = {
  lang: Lang;
  party: PartyRef;
  className?: string;
};

export type RecordStatusBadgeProps = {
  lang: Lang;
  status: PromiseStatus;
  className?: string;
};
