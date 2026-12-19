"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { staff, type Me } from "@/lib/staff/client";
import { ErrorNote, Labelled, inputClass } from "./parts";

/**
 * "What a new account must do first" (§26): the first step still owed in `me.pending`. Until the list is empty every
 * other staff call answers 403, so the console shows only this.
 */
export function PendingSteps({ me, onDone }: { me: Me; onDone: () => void }) {
  const step = me.pending[0];
  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-4">
      {step === "password_change_required" && <ChangePassword me={me} onDone={onDone} />}
      {step === "mfa_enrolment_required" && <EnrolMfa onDone={onDone} />}
      {step === "mfa_sign_in_required" && <SignInAgain onDone={onDone} />}
      {!["password_change_required", "mfa_enrolment_required", "mfa_sign_in_required"].includes(step) && (
        <p className="text-note">The server asks for a step this console does not know: {step}.</p>
      )}
    </section>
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const low = next.toLowerCase();
    const problems = [
      !current && "Enter your current password.",
      next.length < 12 && "The new password needs at least 12 characters.",
      /^\d+$/.test(next) && "The new password cannot be all numbers.",
      next === current && "The new password must differ from the current one.",
      (low.includes(me.username.toLowerCase()) || low.includes(me.display_name.toLowerCase())) && "The new password cannot contain your name.",
      next !== again && "The two new passwords differ.",
    ].filter(Boolean);
    if (problems.length) return setProblem(problems.join(" "));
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
    <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
      <h1 className="text-section-title font-bold">Choose a new password</h1>
      <p className="text-note">An admin set your password, so replace it before you start.</p>
      <Labelled id="current" label="Current password">
        <input id="current" type="password" className={inputClass} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Labelled>
      <Labelled id="new" label="New password" hint="At least 12 characters; not a common password; not all numbers; not like your name.">
        <input id="new" type="password" className={inputClass} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </Labelled>
      <Labelled id="again" label="New password again">
        <input id="again" type="password" className={inputClass} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
      </Labelled>
      {problem && <p className="text-note text-destructive">{problem}</p>}
      <ErrorNote error={error} />
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save new password"}
      </Button>
    </form>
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

  if (codes) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-section-title font-bold">Save your recovery codes</h1>
        <p className="text-note">They are shown only this once. Each one replaces a code once if you lose your phone.</p>
        <ul className="grid grid-cols-2 gap-2 rounded-md border-2 border-border bg-card p-3 font-mono text-note">
          {codes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <Button onClick={onDone}>I have saved them</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-section-title font-bold">Set up two-step sign-in</h1>
      <p className="text-note">Your role needs a code from an authenticator app at every sign-in.</p>
      {!setup ? (
        <Button
          className="self-start"
          disabled={busy}
          onClick={() => run(async () => setSetup(await staff<{ secret: string; otpauth_uri: string }>("auth/me/mfa/enrol", { method: "POST" })))}
        >
          {busy ? "Starting…" : "Start"}
        </Button>
      ) : (
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^\d{6}$/.test(code.trim())) return;
            void run(async () => setCodes((await staff<{ recovery_codes: string[] }>("auth/me/mfa/confirm", { method: "POST", body: { code: code.trim() } })).recovery_codes));
          }}
        >
          {/* shortcut: no QR image (it needs a QR encoder dependency); the link opens the app on a phone and the key can be typed. */}
          <p className="text-note">
            On your phone, <a className="underline" href={setup.otpauth_uri}>open this in your authenticator app</a>, or add an account by hand with this key:
          </p>
          <code className="break-all rounded-md border-2 border-border bg-card p-3 font-mono">{setup.secret.replace(/(.{4})/g, "$1 ").trim()}</code>
          <Labelled id="mfa-code" label="Code from the app" error={code && !/^\d{6}$/.test(code.trim()) ? "Enter the 6 digits the app shows." : undefined}>
            <input id="mfa-code" className={inputClass} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
          </Labelled>
          <ErrorNote error={error} />
          <Button type="submit" disabled={busy || !/^\d{6}$/.test(code.trim())}>
            {busy ? "Checking…" : "Turn on two-step sign-in"}
          </Button>
        </form>
      )}
      {!setup && <ErrorNote error={error} />}
    </div>
  );
}

/** A role that needs 2FA was added during this session: sign out, then sign in again with the code. */
function SignInAgain({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-section-title font-bold">Sign in again</h1>
      <p className="text-note">A role that needs two-step sign-in was added to your account. Sign out, then sign in again with your code.</p>
      <Button
        className="self-start"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await staff("auth/logout", { method: "POST" }).catch(() => null);
          onDone();
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
