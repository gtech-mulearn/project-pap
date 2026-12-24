"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { t, type Lang } from "@/lib/i18n";
import { ReaderError, errorText, reader, type Challenge, type ReaderMe } from "@/lib/reader";
import { ME_KEY, useReaderMe, useReaderSettings } from "./hooks";

type VerifyStepProps = {
  lang: Lang;
  onVerified: () => void;
  onCancel?: () => void;
};

/**
 * Proves an email (or phone) with a one-time code (§25 codes, codes/confirm). The same two calls sign a new reader up
 * and an old one in; a signed-in reader who still owes a contact (`missing`) proves that one, without the consent box.
 * On success the session cookie is set by the proxy and `onVerified` runs (the form then sends what was typed).
 */
export function VerifyStep({ lang, onVerified, onCancel }: VerifyStepProps) {
  const qc = useQueryClient();
  const { data: settings } = useReaderSettings();
  const { data: me } = useReaderMe();
  const signedIn = !!me?.signed_in;
  const channel = me?.missing?.[0] ?? settings?.channels[0] ?? "email";
  const phone = channel === "phone";

  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [challenge, setChallenge] = useState<{
    id: string;
    sentTo: string;
    resendAt: number;
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  // `field` "contact": the API refused the email or phone itself (details.field), so it shows under that box.
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!challenge) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [challenge]);
  const wait = challenge ? Math.max(0, Math.ceil((challenge.resendAt - now) / 1000)) : 0;

  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const sentTo = contact.trim();
      const c = await reader<Challenge>("codes", {
        method: "POST",
        body: {
          channel,
          contact: sentTo,
          lang,
          ...(signedIn ? {} : { consent }),
        },
      });
      setChallenge({
        id: c.challenge_id,
        sentTo,
        resendAt: Date.now() + c.resend_after_seconds * 1000,
      });
      setNow(Date.now());
      setCode("");
    } catch (err) {
      setError({ text: errorText(err), field: err instanceof ReaderError ? err.field : undefined });
    } finally {
      setBusy(false);
    }
  }

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setError(null);
    try {
      const next = await reader<ReaderMe>("codes/confirm", {
        method: "POST",
        body: { challenge_id: challenge.id, code },
      });
      qc.setQueryData(ME_KEY, next);
      if (next.missing?.length) {
        // Another contact is still owed (phone switched on later): prove it the same way.
        setChallenge(null);
        setContact("");
        return;
      }
      onVerified();
    } catch (err) {
      const tries = err instanceof ReaderError ? Number(err.details?.tries_left) : NaN;
      setError({
        text: Number.isFinite(tries)
          ? `${errorText(err)} ${t(lang, "reader.verify.triesLeft", { n: tries })}`
          : errorText(err),
      });
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border-2 border-border bg-secondary p-4">
      <p className="text-row-title">{t(lang, phone ? "reader.verify.titlePhone" : "reader.verify.title")}</p>
      {!challenge ? (
        <form onSubmit={sendCode} className="flex flex-col gap-3">
          <p className="text-row-meta text-muted-foreground">{t(lang, "reader.verify.lead")}</p>
          <label className="flex flex-col gap-1.5">
            <span className="text-row-meta font-bold">
              {t(lang, phone ? "reader.verify.phone" : "reader.verify.email")}
            </span>
            <Input
              type={phone ? "tel" : "email"}
              inputMode={phone ? "tel" : "email"}
              autoComplete={phone ? "tel" : "email"}
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              aria-invalid={error?.field === "contact" || undefined}
            />
            {error?.field === "contact" && (
              <p role="alert" className="text-note font-bold text-destructive">
                {error.text}
              </p>
            )}
          </label>
          {!signedIn && (
            <label className="flex items-start gap-2.5 text-note">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 size-4.5 shrink-0 accent-primary"
              />
              <span>{t(lang, "reader.verify.consent")}</span>
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || !contact.trim() || (!signedIn && !consent)}>
              {busy ? t(lang, "reader.working") : t(lang, "reader.verify.sendCode")}
            </Button>
            {onCancel && (
              <Button type="button" variant="ghost" onClick={onCancel}>
                {t(lang, "reader.verify.cancel")}
              </Button>
            )}
          </div>
        </form>
      ) : (
        <form onSubmit={confirm} className="flex flex-col gap-3">
          <p className="text-note">{t(lang, "reader.verify.codeSent", { contact: challenge.sentTo })}</p>
          <label className="flex flex-col gap-1.5">
            <span className="text-row-meta font-bold">{t(lang, "reader.verify.code")}</span>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="max-w-48 tracking-[0.3em]"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || code.length !== 6}>
              {busy ? t(lang, "reader.working") : t(lang, "reader.verify.confirm")}
            </Button>
            <Button type="button" variant="outline" disabled={busy || wait > 0} onClick={() => sendCode()}>
              {wait > 0 ? t(lang, "reader.verify.resendIn", { s: wait }) : t(lang, "reader.verify.resend")}
            </Button>
          </div>
          <button
            type="button"
            className="w-fit text-row-meta font-bold hover:underline"
            onClick={() => (setChallenge(null), setError(null))}
          >
            {t(lang, "reader.verify.change")}
          </button>
        </form>
      )}
      {error && !(error.field === "contact" && !challenge) && (
        <p role="alert" className="text-note font-bold text-destructive">
          {error.text}
        </p>
      )}
    </div>
  );
}
