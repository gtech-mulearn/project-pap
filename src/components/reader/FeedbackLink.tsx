"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { t, type Lang, type MessageKey } from "@/lib/i18n";
import { errorText, type MessageType, type ReaderSettings } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { useFeature } from "./hooks";

const MessageForm = dynamic(
  () =>
    import("./MessageForm").then(
      (m) => m.MessageForm,
      () => FormFailed,
    ),
  { ssr: false },
);
function FormFailed() {
  return (
    <p role="alert" className="text-note font-bold text-destructive">
      {errorText(null)}
    </p>
  );
}

const FEATURE: Record<MessageType, keyof ReaderSettings["features"]> = {
  comment: "comments",
  error: "error_reports",
  right_of_reply: "right_of_reply",
};
const LABEL: Record<MessageType, MessageKey> = {
  comment: "reader.comment.open",
  error: "reader.error.open",
  right_of_reply: "reader.reply.open",
};

type FeedbackLinkProps = {
  lang: Lang;
  type: MessageType;
  targetId?: string;
  className?: string;
};

/** A link that opens its message form in place; nothing shows while the switch is off or the settings are unread. */
export function FeedbackLink({ lang, type, targetId, className }: FeedbackLinkProps) {
  const on = useFeature(FEATURE[type]);
  const [open, setOpen] = useState(false);
  if (!on) return null;
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-fit text-left text-note font-bold text-emphasis hover:underline"
      >
        {open ? t(lang, "reader.form.close") : t(lang, LABEL[type])}
      </button>
      {open && <MessageForm lang={lang} type={type} targetId={targetId} onClose={() => setOpen(false)} />}
    </div>
  );
}
