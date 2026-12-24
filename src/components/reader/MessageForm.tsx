"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { localePath, t, type Lang } from "@/lib/i18n";
import { ISSUE_KINDS, MAX_TEXT, ReaderError, SENDER_ROLES, errorText, reader, type MessageType } from "@/lib/reader";
import { SETTINGS_KEY } from "./hooks";
import { VerifyStep } from "./VerifyStep";

const fieldClass =
  "w-full rounded-md border-2 border-input bg-card px-4 text-body text-foreground outline-none aria-invalid:border-destructive";
const WEB_LINK = /^https?:\/\/\S+$/i;
/** Switched off while the form was open (§25): load the switches again so the form goes away. */
const SWITCHED_OFF = new Set(["feature_off", "channel_off", "sending_closed", "unavailable"]);

type MessageFormProps = { lang: Lang; type: MessageType; targetId?: string };

/**
 * A private message to staff (POST /reader/messages): a comment on a work, an error report or a right of reply.
 * The reader verifies only when the API asks (401/403), and what they typed stays. One submission key per draft, so a
 * double tap or a retry after a lost answer stores one message.
 */
export function MessageForm({ lang, type, targetId }: MessageFormProps) {
  const qc = useQueryClient();
  const pathname = usePathname();
  const [text, setText] = useState("");
  const [issue, setIssue] = useState<(typeof ISSUE_KINDS)[number]>("number_wrong");
  const [role, setRole] = useState<(typeof SENDER_ROLES)[number]>("representative");
  const [url, setUrl] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const needsUrl = type === "right_of_reply";

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    const link = url.trim();
    if (!text.trim()) return setError(t(lang, "reader.form.needText"));
    if ((needsUrl || link) && !WEB_LINK.test(link)) return setError(t(lang, "reader.form.needDocument"));
    setBusy(true);
    setError(null);
    try {
      const res = await reader<{ reference: string }>("messages", {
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
      setSent(res.reference);
      setVerifying(false);
      setText("");
      setUrl("");
      setKey(crypto.randomUUID());
    } catch (err) {
      if (err instanceof ReaderError && err.needsVerify) {
        setVerifying(true);
      } else {
        if (err instanceof ReaderError && err.code === "exists") setKey(crypto.randomUUID());
        if (err instanceof ReaderError && SWITCHED_OFF.has(err.code))
          void qc.invalidateQueries({ queryKey: SETTINGS_KEY });
        setError(errorText(err));
      }
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex max-w-2xl flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
        <p className="text-row-title">{t(lang, "reader.form.sent", { ref: sent })}</p>
        <p className="text-note text-muted-foreground">{t(lang, "reader.form.sentNote")}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={localePath(lang, "/messages")} className="text-note font-bold text-emphasis hover:underline">
            {t(lang, "reader.messages.title")}
          </Link>
          <Button type="button" variant="outline" onClick={() => setSent(null)}>
            {t(lang, "reader.form.another")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
      <form onSubmit={send} className="flex flex-col gap-3" noValidate>
        <p className="text-row-meta text-muted-foreground">{t(lang, "reader.form.private")}</p>
        {type === "error" && (
          <label className="flex flex-col gap-1.5">
            <span className="text-row-meta font-bold">{t(lang, "reader.form.issue")}</span>
            <select
              value={issue}
              onChange={(e) => setIssue(e.target.value as typeof issue)}
              className={`${fieldClass} h-11`}
            >
              {ISSUE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(lang, `reader.issue.${k}` as const)}
                </option>
              ))}
            </select>
          </label>
        )}
        {type === "right_of_reply" && (
          <label className="flex flex-col gap-1.5">
            <span className="text-row-meta font-bold">{t(lang, "reader.form.role")}</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
              className={`${fieldClass} h-11`}
            >
              {SENDER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(lang, `reader.role.${r}` as const)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-row-meta font-bold">{t(lang, "reader.form.text")}</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_TEXT}
            rows={4}
            required
            className={`${fieldClass} min-h-28 resize-y py-3`}
          />
          <span className="flex justify-between gap-3 text-row-meta text-muted-foreground">
            <span>{t(lang, "reader.form.textHint")}</span>
            <span className="shrink-0 tabular-nums">
              {t(lang, "reader.form.count", { n: text.length, max: MAX_TEXT })}
            </span>
          </span>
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
              onChange={(e) => setUrl(e.target.value)}
              required={needsUrl}
              placeholder="https://"
              className={`${fieldClass} h-11`}
            />
            <span className="text-row-meta text-muted-foreground">{t(lang, "reader.form.documentHint")}</span>
          </label>
        )}
        {!verifying && (
          <Button type="submit" disabled={busy} className="self-start">
            {busy ? t(lang, "reader.form.sending") : t(lang, "reader.form.send")}
          </Button>
        )}
        {error && (
          <p role="alert" className="text-note font-bold text-destructive">
            {error}
          </p>
        )}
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
