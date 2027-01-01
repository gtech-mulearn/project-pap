"use client";

import Link from "next/link";
import { useEffect } from "react";
import { QueryProvider } from "@/components/providers";
import { localePath, t } from "@/lib/i18n";
import { FeedbackLink } from "./FeedbackLink";
import { useReaderMe, useReaderSettings } from "./hooks";
import type { ReaderLinksProps } from "./ReaderLinks";

type ContentProps = Omit<ReaderLinksProps, "className"> & { onEmpty: () => void };

function Content({ lang, recordId, onEmpty }: ContentProps) {
  const me = useReaderMe();
  const settings = useReaderSettings();
  const reports = !!settings.data?.open && settings.data.features.error_reports;
  const empty = !me.isPending && !settings.isPending && !me.data?.signed_in && !reports;
  useEffect(() => {
    if (empty) onEmpty();
  }, [empty, onEmpty]);

  return (
    <>
      {me.data?.signed_in && (
        <Link
          href={localePath(lang, "/messages")}
          className="mb-1 block w-fit py-1 text-note font-bold text-emphasis hover:underline"
        >
          {t(lang, "reader.messages.title")}
        </Link>
      )}
      <FeedbackLink lang={lang} type="error" targetId={recordId} />
    </>
  );
}

/** What ReaderLinks loads when the reader comes near it. */
export function ReaderLinksContent(props: ContentProps) {
  return (
    <QueryProvider>
      <Content {...props} />
    </QueryProvider>
  );
}
