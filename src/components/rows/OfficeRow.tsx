import Link from "next/link";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import type { OfficeRowProps } from "./rows.types";

/** Figma a.row.tilt (Political position, "Other representatives"): one office for the same area. */
export function OfficeRow({ media, title, titleMark, meta, end, href, className }: OfficeRowProps) {
  const body = (
    <>
      <ItemMedia>{media}</ItemMedia>
      <ItemContent>
        <ItemTitle>
          {title}
          {titleMark && <> {titleMark}</>}
        </ItemTitle>
        {meta && <ItemDescription>{meta}</ItemDescription>}
      </ItemContent>
      {end ? (
        <ItemActions>{end}</ItemActions>
      ) : (
        href && (
          <ItemActions aria-hidden="true" className="text-row-title text-emphasis">
            ›
          </ItemActions>
        )
      )}
    </>
  );
  return href ? (
    <Item asChild variant="row" size="row" className={className}>
      <Link href={href}>{body}</Link>
    </Item>
  ) : (
    <Item variant="row" size="row" className={className}>
      {body}
    </Item>
  );
}
