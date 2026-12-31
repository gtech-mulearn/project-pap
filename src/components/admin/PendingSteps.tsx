"use client";

import { CheckIcon, CircleIcon, CopyIcon, DownloadIcon, KeyRoundIcon, LogInIcon, ShieldCheckIcon, SmartphoneIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "./Button";
import { staff, type Me } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { GateCard, PasswordInput, Problem } from "./GateCard";
import { ErrorNote, Labelled, inputClass } from "./parts";

/**
 * "What a new account must do first" (§26): the first step still owed in `me.pending`. Until the list is empty every
 * other staff call answers 403, so the console shows only this.
 */
export function PendingSteps({ me, onDone }: { me: Me; onDone: () => void }) {
  const step = me.pending[0];
  return (
    <>
      {step === "password_change_required" && <ChangePassword me={me} onDone={onDone} />}
      {step === "mfa_enrolment_required" && <EnrolMfa onDone={onDone} />}
      {step === "mfa_sign_in_required" && <SignInAgain onDone={onDone} />}
      {!["password_change_required", "mfa_enrolment_required", "mfa_sign_in_required"].includes(step) && (
        <p className="text-note">The server asks for a step this console does not know: {step}.</p>
      )}
    </>
  );
}

/** POST /auth/me/password. The API's rules: 12+ characters, not common, not all numbers, not like the name, new. */
function ChangePassword({ me, onDone }: { me: Me; onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const low = next.toLowerCase();
  const rules = [
    { text: "At least 12 characters", ok: next.length >= 12 },
    { text: "Not only numbers", ok: next !== "" && !/^\d+$/.test(next) },
    { text: "Without your name or username", ok: next !== "" && !low.includes(me.username.toLowerCase()) && !low.includes(me.display_name.toLowerCase()) },
    { text: "Different from the current one", ok: next !== "" && next !== current },
  ];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return setProblem("Enter the password you signed in with.");
    if (rules.some((r) => !r.ok)) return setProblem("The new password does not meet every point above yet.");
    if (next !== again) return setProblem("The two new passwords differ.");
    setProblem(null);
    setBusy(true);
    setError(null);
    try {
      await staff("auth/me/password", { method: "POST", body: { current_password: current, new_password: next } });
      onDone();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <GateCard icon={KeyRoundIcon} title="Choose your own password" hint="An admin set the one you signed in with, so replace it before you start.">
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <Labelled id="current" label="Current password">
          <PasswordInput id="current" autoFocus autoComplete="current-password" value={current} onChange={(e) => (setCurrent(e.target.value), setProblem(null))} />
        </Labelled>
        <Labelled id="new" label="New password">
          <PasswordInput id="new" autoComplete="new-password" aria-describedby="new-rules" value={next} onChange={(e) => (setNext(e.target.value), setProblem(null))} />
        </Labelled>
        <ul id="new-rules" className="-mt-2 flex flex-col gap-1 text-row-meta">
          {rules.map((r) => (
            <li key={r.text} className={cn("flex items-center gap-2", !r.ok && "text-muted-foreground")}>
              {r.ok ? <CheckIcon aria-hidden className="size-4" /> : <CircleIcon aria-hidden className="size-4" />}
              {r.text}
              {r.ok && <span className="sr-only">: done</span>}
            </li>
          ))}
        </ul>
        <Labelled id="again" label="New password again" error={again && next !== again ? "The two new passwords differ." : undefined}>
          <PasswordInput id="again" autoComplete="new-password" value={again} onChange={(e) => (setAgain(e.target.value), setProblem(null))} />
        </Labelled>
        <Problem>{problem}</Problem>
        <ErrorNote error={error} />
        <Button type="submit" size="wide" disabled={busy}>
          {busy ? "Saving…" : "Save new password"}
        </Button>
      </form>
    </GateCard>
  );
}

/** POST /auth/me/mfa/enrol, then /confirm. The recovery codes are shown once, so the step ends only when saved. */
function EnrolMfa({ onDone }: { onDone: () => void }) {
  const [setup, setSetup] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  if (codes) return <RecoveryCodes codes={codes} onDone={onDone} />;

  return !setup ? (
    <GateCard icon={ShieldCheckIcon} title="Set up two-step sign-in" hint="Your role can change public records, so signing in also needs a code from your phone.">
      <p className="text-note">You need an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator. It takes about a minute.</p>
      <ErrorNote error={error} />
      <Button
        size="wide"
        disabled={busy}
        onClick={() => run(async () => setSetup(await staff<{ secret: string; otpauth_uri: string }>("auth/me/mfa/enrol", { method: "POST" })))}
      >
        {busy ? "Starting…" : "Start"}
      </Button>
    </GateCard>
  ) : (
    <GateCard icon={SmartphoneIcon} title="Connect your phone">
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!/^\d{6}$/.test(code.trim())) return;
          void run(async () => setCodes((await staff<{ recovery_codes: string[] }>("auth/me/mfa/confirm", { method: "POST", body: { code: code.trim() } })).recovery_codes));
        }}
      >
        <div className="flex flex-col gap-2 text-note">
          <p>
            <strong>1. Add PAP to your authenticator app.</strong> Choose “Scan a QR code” in the app and point your phone at this:
          </p>
          {/* Drawn here, never by an outside service: it holds the key. */}
          <QRCodeSVG className="self-center rounded-md" value={setup.otpauth_uri} size={200} marginSize={4} title="QR code to scan with your authenticator app" />
          <p>Cannot scan it? Choose “Enter a setup key” in the app and type this key:</p>
          <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background py-2 pr-2 pl-4">
            <code className="font-mono break-all">{setup.secret.replace(/(.{4})/g, "$1 ").trim()}</code>
            <CopyButton text={setup.secret} what="Key" />
          </div>
          <p className="text-muted-foreground">
            Reading this on the phone itself?{" "}
            <a className="underline underline-offset-4" href={setup.otpauth_uri}>
              Open it in the app
            </a>
          </p>
        </div>
        <Labelled id="mfa-code" label="2. Type the 6 digits the app shows">
          <input id="mfa-code" className={cn(inputClass, "h-11 text-center text-page-title tracking-widest")} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
        </Labelled>
        <ErrorNote error={error} />
        <Button type="submit" size="wide" disabled={busy || code.length !== 6}>
          {busy ? "Checking…" : "Turn on two-step sign-in"}
        </Button>
      </form>
    </GateCard>
  );
}

function CopyButton({ text, what, label }: { text: string; what: string; label?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size={label ? "sm" : "icon"}
      aria-label={label ? undefined : `Copy ${what.toLowerCase()}`}
      onClick={() => void navigator.clipboard.writeText(text).then(() => toast.success(`${what} copied.`), () => toast.error("The browser did not allow copying. Copy it by hand."))}
    >
      <CopyIcon aria-hidden className="size-4" />
      {label}
    </Button>
  );
}

/** The one-time recovery codes: the step ends only once the person says they are kept. */
function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [kept, setKept] = useState(false);
  return (
    <GateCard icon={KeyRoundIcon} title="Save your recovery codes" hint="If you lose your phone, each code signs you in once. They are shown only now.">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-border bg-background p-4 text-center font-mono text-note">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={codes.join("\n")} what="Codes" label="Copy" />
        <Button size="sm" asChild variant="outline">
          <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(`PAP staff console recovery codes. Each works once.\n\n${codes.join("\n")}\n`)}`} download="pap-recovery-codes.txt">
            <DownloadIcon aria-hidden className="size-4" />
            Download
          </a>
        </Button>
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-note">
        <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={kept} onChange={(e) => setKept(e.target.checked)} />I have saved them somewhere safe, not on the same phone.
      </label>
      <Button size="wide" disabled={!kept} onClick={onDone}>
        Open the console
      </Button>
    </GateCard>
  );
}

/** A role that needs 2FA was added during this session: sign out, then sign in again with the code. */
function SignInAgain({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <GateCard icon={LogInIcon} title="Sign in again" hint="You were given a role that needs two-step sign-in. Sign out, then sign in with your code.">
      <Button
        size="wide"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await staff("auth/logout", { method: "POST" }).catch(() => null);
          onDone();
        }}
      >
        {busy ? "Signing out…" : "Sign out"}
      </Button>
    </GateCard>
  );
}
