"use client";

import Link from "next/link";
import { localePath, t, type Lang } from "@/lib/i18n";
import { FeedbackLink } from "./FeedbackLink";
import { useFeature, useReaderMe } from "./hooks";

type ReaderLinksProps = { lang: Lang; recordId?: string; className?: string };

/** The page footnote's "Report an error" (with the page path and, when known, the record) and, once verified, "My messages". */
export function ReaderLinks({ lang, recordId, className }: ReaderLinksProps) {
  const { data: me } = useReaderMe();
  const reports = useFeature("error_reports");
  if (!me?.signed_in && !reports) return null;
  return (
    <div className={className}>
      {me?.signed_in && (
        <Link
          href={localePath(lang, "/messages")}
          className="mb-3 block w-fit text-note font-bold text-emphasis hover:underline"
        >
          {t(lang, "reader.messages.title")}
        </Link>
      )}
      <FeedbackLink lang={lang} type="error" targetId={recordId} />
    </div>
  );
}
