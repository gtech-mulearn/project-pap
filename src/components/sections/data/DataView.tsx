import type { ReactNode } from "react";
import { RecordShell } from "@/components/sections/records/RecordShell";
import { Card } from "@/components/ui";
import { localePath, t, type Lang } from "@/lib/i18n";

const API_GUIDE = "https://github.com/gtech-mulearn/project-pap-backend/blob/dev/API_REFERENCE.md";

/**
 * Open data (#138; no Figma frame): the public API, its OpenAPI file, name matching and the change log. `api` is the
 * API's base address. Downloads and reuse terms are left out until the data licence is decided (backend #77).
 */
export function DataView({ lang, api }: { lang: Lang; api: string }) {
  return (
    <RecordShell
      lang={lang}
      trail={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "data.title") }]}
      eyebrow={t(lang, "data.eyebrow")}
      title={t(lang, "data.title")}
      summary={t(lang, "data.summary")}
    >
      <div className="mt-8 grid gap-5 desk:grid-cols-2">
        <Section title={t(lang, "data.api")} body={t(lang, "data.api_body")}>
          <Code label={t(lang, "data.address")}>{api}</Code>
          <Code label={t(lang, "data.example")}>{`curl "${api}/places?limit=5"`}</Code>
          <External href={API_GUIDE}>{t(lang, "data.api_guide")}</External>
        </Section>

        <Section title={t(lang, "data.openapi")} body={t(lang, "data.openapi_body")}>
          <Code label={t(lang, "data.openapi_types")}>{`npx openapi-typescript ${api}/schema -o api.d.ts`}</Code>
          <External href={`${api}/schema`}>{t(lang, "data.openapi_open")}</External>
        </Section>

        <Section title={t(lang, "data.match")} body={t(lang, "data.match_body")}>
          <ol className="list-decimal space-y-1 pl-5 text-body leading-relaxed">
            <li>{t(lang, "data.match_step1")}</li>
            <li>{t(lang, "data.match_step2")}</li>
            <li>{t(lang, "data.match_step3")}</li>
          </ol>
          <Code label={t(lang, "data.match_address")}>{`${api}/reconcile`}</Code>
          <p className="text-body leading-relaxed">{t(lang, "data.match_people")}</p>
        </Section>

        <Section title={t(lang, "data.changes")} body={t(lang, "data.changes_body")}>
          <External href={`${api}/changes?order=newest`}>{t(lang, "data.changes_open")}</External>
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

/** An address or command to copy, under what it is. Long ones wrap, so a phone shows all of it. */
function Code({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <p className="text-chip font-bold">{label}</p>
      <code className="mt-1 block rounded-sm bg-code px-3 py-2.5 font-mono text-[13px] wrap-anywhere">{children}</code>
    </div>
  );
}

function External({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="w-fit text-button text-emphasis underline underline-offset-4">
      {children} <span aria-hidden="true">↗</span>
    </a>
  );
}
