import type { Lang } from "@/lib/i18n";
import type { Person } from "@/data/people";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { StatTile } from "@/components/ui/StatTile";

type Activity = NonNullable<Person["activity"]>;

/**
 * Figma "Slot · Activity (MLA: Niyamasabha)" (08): Block with "All 120 questions ›" (go:22), intro caption,
 * four record tiles, note caption, latest question rows (go:22).
 * Tiles — desktop ≥1280: four in a row; 1024–1279 (no frame): 2 × 2, as on 03;
 * phone: 157 px wide as drawn in Figma, which leaves one per row in the 390 frame (two need 326 px of 324).
 */
export function ActivityBlock({ lang, activity }: { lang: Lang; activity: Activity }) {
  return (
    <Block title={activity.title[lang]} action={{ label: activity.link.label[lang], href: activity.link.href }}>
      <p className="t-caption w-full text-muted-foreground">{activity.intro[lang]}</p>
      <div className="flex w-full flex-wrap content-start items-start gap-3 xl:flex-nowrap">
        {activity.tiles.map((t) => (
          <StatTile
            key={t.id}
            href={t.href}
            icon={t.icon}
            label={t.label[lang]}
            value={t.value[lang]}
            caption={t.caption[lang]}
            className="w-[157px] shrink-0 desktop:w-[calc(50%-6px)] xl:w-auto xl:min-w-px xl:flex-1 xl:shrink"
          />
        ))}
      </div>
      <p className="t-caption w-full text-muted-foreground">{activity.note[lang]}</p>
      <div className="flex w-full flex-col items-start gap-3">
        {activity.questions.slice(0, activity.latestCount).map((q) => (
          <ListRow
            key={q.id}
            href={activity.link.href}
            icon="doc"
            label={q.label[lang]}
            title={q.title[lang]}
            caption={q.caption[lang]}
          />
        ))}
      </div>
    </Block>
  );
}
