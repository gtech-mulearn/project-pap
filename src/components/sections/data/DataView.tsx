import Link from "next/link";
import type { ReactNode } from "react";
import { RecordShell } from "@/components/sections/records/RecordShell";
import { Card } from "@/components/ui";
import { localePath, t, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";

// The setting's name, never its value: the site reads a dev server, whose address must not be public. The API guide is
// not linked for the same reason. When the production API is live, show its address and link the guide, at the branch or
// tag that matches that API (not `dev`).
const API = "$PAP_API_BASE_URL";

/**
 * Open data (#138; no Figma frame): the public API, its OpenAPI file, name matching and the change log.
 * Downloads and reuse terms are left out until the data licence is decided (backend #77).
 */
export function DataView({ lang }: { lang: Lang }) {
  return (
    <RecordShell
      lang={lang}
      trail={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "data.title") }]}
      eyebrow={t(lang, "data.eyebrow")}
      title={t(lang, "data.title")}
      summary={t(lang, "data.summary")}
    >
      <p className="mt-6 text-body leading-relaxed">{t(lang, "data.address_note", { name: API })}</p>
      <div className="mt-8 grid gap-5 desk:grid-cols-2">
        <Section title={t(lang, "data.api")} body={t(lang, "data.api_body")}>
          <Code label={t(lang, "data.example")}>{`curl "${API}/places?limit=5"`}</Code>
        </Section>

        <Section title={t(lang, "data.openapi")} body={t(lang, "data.openapi_body")}>
          <Code label={t(lang, "data.openapi_types")}>{`npx openapi-typescript "${API}/schema" -o api.d.ts`}</Code>
        </Section>

        <Section title={t(lang, "data.match")} body={t(lang, "data.match_body")}>
          <ol className="list-decimal space-y-1 pl-5 text-body leading-relaxed">
            <li>{t(lang, "data.match_step1")}</li>
            <li>{t(lang, "data.match_step2")}</li>
            <li>{t(lang, "data.match_step3")}</li>
          </ol>
          <Code label={t(lang, "data.match_address")}>{`${API}/reconcile`}</Code>
          <p className="text-body leading-relaxed">{t(lang, "data.match_people")}</p>
        </Section>

        <Section title={t(lang, "data.changes")} body={t(lang, "data.changes_body")}>
          <Code label={t(lang, "data.changes_open")}>{`curl "${API}/changes?order=newest"`}</Code>
          <Link href={localePath(lang, routes.changes())} prefetch={false} className="w-fit py-1 font-bold underline underline-offset-4 hover:text-emphasis">
            {t(lang, "changes.see")}
          </Link>
        </Section>
      </div>
    </RecordShell>
  );
}

function Section({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <Card asChild className="min-w-0 gap-4 rounded-md p-5">
      <section>
        <h2 className="text-section-title">{title}</h2>
        <p className="text-body leading-relaxed">{body}</p>
        {children}
      </section>
    </Card>
  );
}

/** An address or command to copy (one click selects it), under what it is. Long ones wrap, so a phone shows all of it. */
function Code({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <p className="text-chip font-bold">{label}</p>
      <code translate="no" className="mt-1 block rounded-sm bg-code px-3 py-2.5 font-mono text-[13px] wrap-anywhere select-all">{children}</code>
    </div>
  );
}
