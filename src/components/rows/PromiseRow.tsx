import { RecordStatusBadge } from "@/components/badges";
import { Badge, Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import { pick } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import type { PromiseRowProps } from "./rows.types";

/**
 * Figma a.row.tilt in the 13b promise list: category, promise, the document behind its status, and the status.
 * On a phone the badge drops under the text when the row is narrow (Figma phone 13b).
 * shortcut: not a link yet; it opens the promise page once that page is built.
 */
export function PromiseRow({ lang, promise }: PromiseRowProps) {
  const evidence = pick(promise.evidence, lang);
  return (
    <Item variant="row" size="row" className="flex-wrap hover:bg-card">
      {promise.category && (
        <ItemMedia>
          <Badge variant="category">{pick(promise.category, lang)}</Badge>
        </ItemMedia>
      )}
      <ItemContent className="min-w-48">
        <ItemTitle>{pick(promise.title, lang)}</ItemTitle>
        <ItemDescription>
          {evidence ? t(lang, "person.evidence", { document: evidence }) : t(lang, "mla.no_official_record_yet")}
        </ItemDescription>
      </ItemContent>
      <ItemActions className="ml-auto">
        <RecordStatusBadge lang={lang} status={promise.status} />
      </ItemActions>
    </Item>
  );
}
