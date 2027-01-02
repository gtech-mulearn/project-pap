"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui";
import { t, type Lang, type MessageKey } from "@/lib/i18n";
import { errorText, type MessageType, type ReaderSettings } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { useFeature } from "./hooks";
import type { MessageDraft } from "./MessageForm";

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

/** A link that opens its message form in a pop-up; nothing shows while the switch is off or the settings are unread. */
export function FeedbackLink({ lang, type, targetId, className }: FeedbackLinkProps) {
  const on = useFeature(FEATURE[type]);
  const [open, setOpen] = useState(false);
  // Kept here, so that closing the pop-up by mistake loses nothing, and sending again after it stores one message.
  const [draft, setDraft] = useState<MessageDraft | null>(null);
  if (!on) return null;

  function onOpenChange(next: boolean) {
    setDraft((d) => d ?? { text: "", issue: "number_wrong", role: "representative", url: "", key: crypto.randomUUID() });
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger className={cn("block w-fit py-1 text-left text-note font-bold text-emphasis hover:underline", className)}>
        {t(lang, LABEL[type])}
      </DialogTrigger>
      <DialogContent title={t(lang, LABEL[type])} closeLabel={t(lang, "reader.form.close")}>
        {draft && (
          <MessageForm
            lang={lang}
            type={type}
            targetId={targetId}
            draft={draft}
            onChange={(changed) => setDraft((d) => d && { ...d, ...changed })}
            onClose={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
