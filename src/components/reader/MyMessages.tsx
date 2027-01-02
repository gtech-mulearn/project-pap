"use client";

import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { basePath, localePath, t, type Lang, type MessageKey } from "@/lib/i18n";
import { ISSUE_KINDS, errorText, reader, readerPage, type ReaderMessage } from "@/lib/reader";
import { fetchRecordNames } from "@/lib/reader-names";
import { ME_KEY, useReaderMe } from "./hooks";
import { VerifyStep } from "./VerifyStep";

const MESSAGES_KEY = ["reader", "messages"] as const;
/** The API's default page (1 to 100); newest first, "Show more" reads the next. */
const PAGE = 50;
/** Only a path on this site is linked (the API stores the path the form sent). */
const sitePath = (path: string | null) => (path && path.startsWith("/") && !path.startsWith("//") ? path : null);
/** The link's words when the record has no name (yet): what kind of page it opens, never its address or ID. */
function pageLabel(m: ReaderMessage, path: string): MessageKey {
  const page = path.replace(/^\/ml(?=\/)/, "");
  if (m.record_id?.startsWith("pap-work:") || page.startsWith("/projects/")) return "reader.messages.viewProject";
  if (
    m.record_id?.startsWith("pap-person:") ||
    /^\/(mla|mp|mayor|chairperson|president|councillor|member|candidate)\//.test(page)
  ) {
    return "reader.messages.viewProfile";
  }
  return "reader.messages.viewPage";
}

const issueLabel = (lang: Lang, kind: string) =>
  ISSUE_KINDS.find((k) => k === kind) ? t(lang, `reader.issue.${kind as (typeof ISSUE_KINDS)[number]}` as const) : kind;

/** "My messages" (GET /reader/messages): the reader's own messages and staff replies, sign out, delete my data. */
export function MyMessages({ lang }: { lang: Lang }) {
  const qc = useQueryClient();
  const me = useReaderMe();
  const signedIn = !!me.data?.signed_in;
  const list = useInfiniteQuery({
    queryKey: MESSAGES_KEY,
    queryFn: ({ pageParam }) => readerPage<ReaderMessage>(`messages?limit=${PAGE}&offset=${pageParam}`),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const shown = pages.reduce((n, p) => n + p.data.length, 0);
      return last.data.length > 0 && shown < last.total ? shown : undefined;
    },
    enabled: signedIn,
    retry: false,
  });
  const messages = list.data?.pages.flatMap((p) => p.data) ?? [];
  const ids = [...new Set(messages.flatMap((m) => (m.record_id ? [m.record_id] : [])))].sort();
  const names = useQuery({
    queryKey: ["reader", "names", ids],
    queryFn: () => fetchRecordNames(ids),
    enabled: ids.length > 0,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
    retry: false,
  });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function leave(kind: "sign-out" | "delete") {
    setBusy(true);
    setError(null);
    try {
      await reader(kind === "delete" ? "me" : "sign-out", {
        method: kind === "delete" ? "DELETE" : "POST",
      });
      qc.setQueryData(ME_KEY, { signed_in: false });
      qc.removeQueries({ queryKey: MESSAGES_KEY });
      qc.removeQueries({ queryKey: ["reader", "rating"] });
      setConfirming(false);
      setNotice(t(lang, kind === "delete" ? "reader.messages.deleted" : "reader.messages.signedOut"));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  // As high as the sign-in form most readers get next, so the footer stays where it is (#239).
  if (me.isPending) return <p className="min-h-80 text-note text-muted-foreground">{t(lang, "reader.loading")}</p>;
  if (me.isError) return <Failed lang={lang} text={errorText(me.error)} retry={() => me.refetch()} />;

  if (!signedIn) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        {notice && (
          <p role="status" className="text-note font-bold">
            {notice}
          </p>
        )}
        <p className="text-body">{t(lang, "reader.messages.signIn")}</p>
        <VerifyStep
          lang={lang}
          onVerified={() => (setNotice(null), void qc.invalidateQueries({ queryKey: MESSAGES_KEY }))}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-md border-2 border-border bg-card px-4 py-3.5 desk:flex-row desk:flex-wrap desk:items-center desk:justify-between">
        <p className="text-note">
          {me.data?.email ? t(lang, "reader.messages.signedInAs", { email: me.data.email }) : null}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={() => leave("sign-out")}>
            {t(lang, "reader.messages.signOut")}
          </Button>
          {!confirming && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setConfirming(true)}>
              {t(lang, "reader.messages.delete")}
            </Button>
          )}
        </div>
        {confirming && (
          <div role="alert" className="flex flex-col gap-2 desk:basis-full">
            <p className="text-note">{t(lang, "reader.messages.deleteConfirm")}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={busy}
                onClick={() => leave("delete")}
                className="bg-destructive text-primary-foreground hover:bg-destructive/90"
              >
                {busy ? t(lang, "reader.working") : t(lang, "reader.messages.deleteYes")}
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>
                {t(lang, "reader.verify.cancel")}
              </Button>
            </div>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="text-note font-bold text-destructive">
          {error}
        </p>
      )}

      {list.isPending ? (
        <p className="text-note text-muted-foreground">{t(lang, "reader.loading")}</p>
      ) : !list.data ? (
        <Failed lang={lang} text={errorText(list.error)} retry={() => list.refetch()} />
      ) : messages.length === 0 ? (
        <p className="text-body text-muted-foreground">{t(lang, "reader.messages.empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {messages.map((m) => {
            const path = sitePath(m.page_path);
            const name = m.record_id ? names.data?.[m.record_id]?.[lang] : undefined;
            return (
              <li
                key={m.reference}
                className="flex flex-col gap-2 rounded-md border-2 border-border bg-card px-4 py-3.5"
              >
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-row-meta text-muted-foreground">
                  <span className="font-bold text-foreground">{m.reference}</span>
                  <span>{t(lang, `reader.type.${m.type}` as const)}</span>
                  {m.issue_kind && <span>{issueLabel(lang, m.issue_kind)}</span>}
                  <span className="rounded-full bg-secondary px-2 font-bold text-foreground">
                    {t(lang, `reader.state.${m.state}` as const)}
                  </span>
                  <time dateTime={m.sent_at}>{formatDate(m.sent_at, lang)}</time>
                </p>
                <p className="text-body break-words whitespace-pre-wrap">{m.text}</p>
                {path && (
                  <Link href={localePath(lang, basePath(path))} className="w-fit text-row-meta font-bold break-words text-emphasis hover:underline">
                    {name ? t(lang, "reader.messages.on", { name }) : t(lang, pageLabel(m, path))}
                  </Link>
                )}
                {m.replies.map((r, i) => (
                  <div key={i} className="rounded-md bg-secondary px-3 py-2.5">
                    <p className="text-row-meta font-bold">
                      {t(lang, "reader.messages.reply")} ·{" "}
                      <time dateTime={r.sent_at}>{formatDate(r.sent_at, lang)}</time>
                    </p>
                    <p className="text-note break-words whitespace-pre-wrap">{r.text}</p>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      )}
      {list.isFetchNextPageError ? (
        <Failed lang={lang} text={errorText(list.error)} retry={() => list.fetchNextPage()} />
      ) : (
        list.hasNextPage && (
          <Button
            type="button"
            variant="outline"
            disabled={list.isFetchingNextPage}
            onClick={() => list.fetchNextPage()}
            className="self-start"
          >
            {list.isFetchingNextPage ? t(lang, "reader.loading") : t(lang, "reader.messages.more")}
          </Button>
        )
      )}
    </div>
  );
}

function Failed({ lang, text, retry }: { lang: Lang; text: string; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="text-note font-bold text-destructive">{text}</p>
      <Button type="button" variant="outline" onClick={retry}>
        {t(lang, "reader.retry")}
      </Button>
    </div>
  );
}
