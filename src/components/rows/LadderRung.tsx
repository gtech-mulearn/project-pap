import Link from "next/link";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import type { LadderRungProps } from "./rows.types";

/** Figma V6/Ladder rung (583:247): one office on the In charge here ladder. */
export function LadderRung({ caption, name, avatar, href, current }: LadderRungProps) {
  const body = (
    <>
      <ItemMedia>{avatar}</ItemMedia>
      <ItemContent className="gap-0.5">
        <ItemDescription className="text-caption font-bold whitespace-nowrap text-emphasis uppercase">{caption}</ItemDescription>
        <ItemTitle className="text-row-name whitespace-nowrap">{name}</ItemTitle>
      </ItemContent>
    </>
  );
  return href ? (
    <Item asChild variant="rung" size="rung" className="hover:bg-accent">
      <Link href={href} aria-current={current ? "page" : undefined}>
        {body}
      </Link>
    </Item>
  ) : (
    <Item variant="rung" size="rung" aria-current={current ? "page" : undefined}>
      {body}
    </Item>
  );
}
