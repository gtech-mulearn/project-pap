import { t, type Lang } from "@/lib/i18n";

/**
 * Figma "Verify mark": dashed 18 px circle with "?" — a value awaiting verification (no second person has checked it).
 * With `lang` the mark explains itself: screen readers hear "Awaiting independent verification", a mouse sees it as a
 * tooltip. Without it the caller adds that text itself.
 */
export function VerifyMark({ lang }: { lang?: Lang } = {}) {
  const mark = (
    <span
      aria-hidden
      className="font-latin flex size-[18px] shrink-0 items-center justify-center overflow-hidden rounded-[9px] border-[1.5px] border-dashed border-muted-foreground text-[11px] leading-[20px] font-bold text-muted-foreground"
    >
      ?
    </span>
  );
  if (!lang) return mark;
  const label = t(lang, "placePage.verify");
  return (
    <span title={label} className="inline-flex shrink-0 align-middle">
      {mark}
      <span className="sr-only">{label}</span>
    </span>
  );
}
