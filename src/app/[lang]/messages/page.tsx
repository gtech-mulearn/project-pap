import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QueryProvider } from "@/components/providers";
import { MyMessages } from "@/components/reader";
import { RecordShell } from "@/components/sections/records/RecordShell";
import { isLang, localePath, t } from "@/lib/i18n";
import { pageMeta } from "@/lib/page-meta";

type Params = PageProps<"/[lang]/messages">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return {
    ...pageMeta({ lang, path: "/messages", title: t(lang, "reader.messages.title"), description: t(lang, "reader.messages.lead") }),
    robots: { index: false },
  };
}

/** "My messages", route /messages: a verified reader's own messages to staff and the replies (API reference §25). */
export default async function MessagesPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <RecordShell
        lang={lang}
        trail={[
          { label: t(lang, "district.kerala"), href: localePath(lang, "/") },
          { label: t(lang, "reader.messages.title") },
        ]}
        eyebrow={t(lang, "reader.messages.eyebrow")}
        title={t(lang, "reader.messages.title")}
        summary={<span>{t(lang, "reader.messages.lead")}</span>}
      >
        <div className="mt-8 desk:mt-10">
          <QueryProvider>
            <MyMessages lang={lang} />
          </QueryProvider>
        </div>
      </RecordShell>
    </main>
  );
}
