import Link from "next/link";
import { RecordStatusBadge } from "@/components/badges";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { Badge, Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import { langsOf, otherLang, pick } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import type { PromiseRowProps } from "./rows.types";

/**
 * Figma a.row.tilt in the 13b promise list: category, promise, the document behind its status, and the status.
 * On a phone the badge drops under the text when the row is narrow (Figma phone 13b).
 * With `href` the row opens the promise page (Records · 18).
 */
export function PromiseRow({ lang, promise, href }: PromiseRowProps) {
  const evidence = pick(promise.evidence, lang);
  const body = (
    <>
      {promise.category && (
        <ItemMedia>
          <Badge variant="category">{pick(promise.category, lang)}</Badge>
        </ItemMedia>
      )}
      <ItemContent className="min-w-48">
        <ItemTitle>
          <span lang={otherLang(langsOf(promise.title), lang)}>{pick(promise.title, lang)}</span>
          {promise.titleAwaiting && <> <VerifyMark lang={lang} /></>}
        </ItemTitle>
        {(evidence || promise.status !== "no_record") && (
          <ItemDescription>
            {evidence ? t(lang, "person.evidence", { document: evidence }) : t(lang, "mla.no_official_record_yet")}
          </ItemDescription>
        )}
      </ItemContent>
      <ItemActions className="ml-auto">
        <RecordStatusBadge lang={lang} status={promise.status} />
      </ItemActions>
    </>
  );
  return href ? (
    <Item variant="row" size="row" className="flex-wrap hover:bg-accent" asChild>
      <Link href={href}>{body}</Link>
    </Item>
  ) : (
    <Item variant="row" size="row" className="flex-wrap hover:bg-card">
      {body}
    </Item>
  );
}
