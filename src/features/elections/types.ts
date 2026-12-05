import type { ElectionFilterKey } from "@/lib/elections";

/** One option of the 03 election filter: its key ("none" for Now), label and link. */
export type ElectionFilterOption = { key: ElectionFilterKey; label: string; href: string };

/** The filter's options: never empty ("Now" first). */
export type ElectionFilterOptions = [ElectionFilterOption, ...ElectionFilterOption[]];

/** Props of ElectionFilter. */
export type ElectionFilterProps = {
  /** Accessible name ("Election"). */
  label: string;
  options: ElectionFilterOptions;
  /** Key of the selected option. */
  current: ElectionFilterKey;
};
