import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import type { PersonPromise } from "@/lib/person";

export type LadderRungProps = {
  /** The office or place, in caps (LOK SABHA · ERNAKULAM). */
  caption: string;
  name: string;
  avatar: ReactNode;
  /** No link when the place has no page yet. The page you are on still links to itself (marked current). */
  href?: string;
  current?: boolean;
};

export type OfficeRowProps = {
  media: ReactNode;
  title: string;
  /** Beside the title: the "?" mark of a title awaiting a check. */
  titleMark?: ReactNode;
  /** The office, or what the row covers. */
  meta?: string;
  /** Right-hand end: a party chip, or nothing (a link row then shows "›"). */
  end?: ReactNode;
  href?: string;
  className?: string;
};

export type PromiseRowProps = {
  lang: Lang;
  promise: PersonPromise;
  /** The promise page (Records · 18). */
  href?: string;
};
