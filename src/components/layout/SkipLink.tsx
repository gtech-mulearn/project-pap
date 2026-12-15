import { Button } from "@/components/ui";
import { t } from "@/lib/i18n";
import type { SkipLinkProps } from "./layout.types";

/** First focusable element on every page (accessibility README). Hidden until focused. */
export function SkipLink({ lang, targetId }: SkipLinkProps) {
  return (
    <Button asChild className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">
      <a href={`#${targetId}`}>{t(lang, "a11y.skipToContent")}</a>
    </Button>
  );
}
