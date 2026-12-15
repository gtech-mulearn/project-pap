import type { Metadata } from "next";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import { about } from "@/data/about";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: `${site.nav.about[lang]} · ${site.name[lang]}` };
}

/**
 * G – Trust and help → T9 Static: 21 About, route /about (go:21 from the top bar).
 * Desktop (≥1024): Figma 194:14129 (EN) / 194:14352 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:14250 (EN) / 194:14473 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * "Last updated" is the site date (G-6: the page shows no record). Rows open Browse by place (G-11).
 * Ends with the sample-data notice, as 18, 19 and 24 do (added after the PR #9 review).
 */
export default async function AboutPage() {
  const lang = await getLang();

  return (
    <>
      <SiteHeader lang={lang} variant="page" current="about" phoneTitle={site.nav.about[lang]} />
      <Breadcrumb lang={lang} trail={[{ label: site.nav.about }]} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{about.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{about.title[lang]}</h1>
          <p className="t-body w-full text-body">{about.intro[lang]}</p>
        </div>

        <Block title={about.showsTitle[lang]}>
          <div className="flex w-full flex-col items-start gap-3">
            {about.rows.map((r) => (
              <ListRow key={r.id} href={r.href} icon={r.icon} title={r.title[lang]} caption={r.caption[lang]} />
            ))}
          </div>
        </Block>

        {about.sections.map((s) => (
          <Block key={s.id} title={s.title[lang]}>
            <p className="t-body w-full text-body">{s.body[lang]}</p>
          </Block>
        ))}

        {/* Sample-data notice (PR #9 review): the copy says "only official public records", but every name and figure
            here is sample data. Same approved sentence and style as the funds pages (18, 19, 24); the footer that
            carried it was removed on 24 Nov 2026. */}
        <p className="t-caption w-full text-muted-foreground">{site.footer.prototype[lang]}</p>
      </main>
    </>
  );
}
