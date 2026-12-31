"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui";
import { t, type Lang, type MessageKey } from "@/lib/i18n";
import type { MessageType, ReaderSettings } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { useFeature } from "./hooks";
import { MessageForm } from "./MessageForm";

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
  // Kept here, so that closing the pop-up by mistake loses no writing.
  const [text, setText] = useState("");
  if (!on) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={cn("block w-fit text-left text-note font-bold text-emphasis hover:underline", className)}>
        {t(lang, LABEL[type])}
      </DialogTrigger>
      <DialogContent title={t(lang, LABEL[type])} closeLabel={t(lang, "reader.form.close")}>
        <MessageForm lang={lang} type={type} targetId={targetId} text={text} setText={setText} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
