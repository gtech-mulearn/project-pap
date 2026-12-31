"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { localePath, t, type Lang } from "@/lib/i18n";
import { ISSUE_KINDS, MAX_TEXT, ReaderError, SENDER_ROLES, errorText, reader, type MessageType } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { SETTINGS_KEY } from "./hooks";
import { VerifyStep } from "./VerifyStep";

const fieldClass =
  "w-full rounded-md border-2 border-input bg-card px-4 text-body text-foreground outline-none aria-invalid:border-destructive";
const WEB_LINK = /^https?:\/\/\S+$/i;
/** Switched off while the form was open (§25): load the switches again so the form goes away. */
const SWITCHED_OFF = new Set(["feature_off", "channel_off", "sending_closed", "unavailable"]);

export type MessageDraft = {
  text: string;
  issue: (typeof ISSUE_KINDS)[number];
  role: (typeof SENDER_ROLES)[number];
  url: string;
  /** The submission key. */
  key: string;
};

type MessageFormProps = {
  lang: Lang;
  type: MessageType;
  targetId?: string;
  draft: MessageDraft;
  onChange: (changed: Partial<MessageDraft>) => void;
  onClose: () => void;
};

/**
 * A private message to staff (POST /reader/messages): a comment on a work, an error report or a right of reply.
 * The reader verifies only when the API asks (401/403), and what they typed stays. One submission key per draft, so a
 * double tap or a retry after a lost answer stores one message.
 */
export function MessageForm({ lang, type, targetId, draft, onChange, onClose }: MessageFormProps) {
  const qc = useQueryClient();
  const pathname = usePathname();
  const { text, issue, role, url, key } = draft;
  const [busy, setBusy] = useState(false);
  // `field`: the request field the error is about (the API's details.field), shown by that field.
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [sent, setSent] = useState(false);
  const needsUrl = type === "right_of_reply";
  const fields = ["text", type === "error" && "issue_kind", needsUrl && "sender_role", type !== "comment" && "document_url"];
  const errorAt = (field: string) => (error?.field === field ? error.text : null);
  const invalid = (field: string) => error?.field === field || undefined;

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    const link = url.trim();
    if (!text.trim()) return setError({ text: t(lang, "reader.form.needText"), field: "text" });
    if ((needsUrl || link) && !WEB_LINK.test(link))
      return setError({ text: t(lang, "reader.form.needDocument"), field: "document_url" });
    setBusy(true);
    setError(null);
    try {
      await reader("messages", {
        method: "POST",
        body: {
          type,
          text: text.trim(),
          lang,
          page_path: pathname,
          submission_key: key,
          ...(targetId ? { target_id: targetId } : {}),
          ...(type === "error" ? { issue_kind: issue } : {}),
          ...(type === "right_of_reply" ? { sender_role: role } : {}),
          ...(type !== "comment" && link ? { document_url: link } : {}),
        },
      });
      setSent(true);
      setVerifying(false);
      onChange({ text: "", url: "", key: crypto.randomUUID() });
    } catch (err) {
      if (err instanceof ReaderError && err.needsVerify) {
        setVerifying(true);
      } else {
        if (err instanceof ReaderError && err.code === "exists") onChange({ key: crypto.randomUUID() });
        if (err instanceof ReaderError && SWITCHED_OFF.has(err.code))
          void qc.invalidateQueries({ queryKey: SETTINGS_KEY });
        setError({ text: errorText(err), field: err instanceof ReaderError ? err.field : undefined });
      }
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <p className="text-row-title">{t(lang, "reader.form.sent")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={localePath(lang, "/messages")} className="mr-2 text-note font-bold text-emphasis hover:underline">
            {t(lang, "reader.messages.title")}
          </Link>
          <Button type="button" variant="outline" onClick={() => setSent(false)}>
            {t(lang, "reader.form.another")}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t(lang, "reader.form.close")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={send} className="flex flex-col gap-3" noValidate>
        <p className="text-row-meta text-muted-foreground">{t(lang, "reader.form.private")}</p>
        {type === "error" && (
          <label className="flex flex-col gap-1.5">
            <span className="text-row-meta font-bold">{t(lang, "reader.form.issue")}</span>
            <select
              value={issue}
              onChange={(e) => onChange({ issue: e.target.value as typeof issue })}
              aria-invalid={invalid("issue_kind")}
              className={cn(fieldClass, "h-11")}
            >
              {ISSUE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(lang, `reader.issue.${k}` as const)}
                </option>
              ))}
            </select>
            <FieldError text={errorAt("issue_kind")} />
          </label>
        )}
        {type === "right_of_reply" && (
          <label className="flex flex-col gap-1.5">
            <span className="text-row-meta font-bold">{t(lang, "reader.form.role")}</span>
            <select
              value={role}
              onChange={(e) => onChange({ role: e.target.value as typeof role })}
              aria-invalid={invalid("sender_role")}
              className={cn(fieldClass, "h-11")}
            >
              {SENDER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(lang, `reader.role.${r}` as const)}
                </option>
              ))}
            </select>
            <FieldError text={errorAt("sender_role")} />
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-row-meta font-bold">{t(lang, "reader.form.text")}</span>
          <textarea
            value={text}
            onChange={(e) => onChange({ text: e.target.value })}
            maxLength={MAX_TEXT}
            rows={4}
            required
            aria-invalid={invalid("text")}
            className={cn(fieldClass, "min-h-28 resize-y py-3")}
          />
          <span className="flex justify-between gap-3 text-row-meta text-muted-foreground">
            <span>{t(lang, "reader.form.textHint")}</span>
            <span className="shrink-0 tabular-nums">
              {t(lang, "reader.form.count", { n: text.length, max: MAX_TEXT })}
            </span>
          </span>
          <FieldError text={errorAt("text")} />
        </label>
        {type !== "comment" && (
          <label className="flex flex-col gap-1.5">
            <span className="text-row-meta font-bold">
              {t(lang, needsUrl ? "reader.form.document" : "reader.form.documentOptional")}
            </span>
            <input
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => onChange({ url: e.target.value })}
              required={needsUrl}
              aria-invalid={invalid("document_url")}
              placeholder="https://"
              className={cn(fieldClass, "h-11")}
            />
            <span className="text-row-meta text-muted-foreground">{t(lang, "reader.form.documentHint")}</span>
            <FieldError text={errorAt("document_url")} />
          </label>
        )}
        {!verifying && (
          <Button type="submit" disabled={busy} className="self-start">
            {busy ? t(lang, "reader.form.sending") : t(lang, "reader.form.send")}
          </Button>
        )}
        {error && !fields.includes(error.field ?? "") && <FieldError text={error.text} />}
      </form>
      {verifying && (
        <VerifyStep
          lang={lang}
          onVerified={() => (setVerifying(false), void send())}
          onCancel={() => setVerifying(false)}
        />
      )}
    </div>
  );
}

/** An error line: by its field, or under the form when no field on it is to blame. */
function FieldError({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="text-note font-bold text-destructive">
      {text}
    </p>
  ) : null;
}
