"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { StaffError, staff, type Me } from "@/lib/staff/client";
import { ErrorNote, Labelled, inputClass } from "./parts";

type LoginAnswer = { signed_in: boolean; mfa_required?: boolean; mfa_token?: string; user?: Me };

/**
 * Sign-in (§26): the password step, then the 2FA code step when the account has 2FA. The tokens never reach this
 * page: the proxy keeps them in httpOnly cookies. The 2FA step token lives only in this component's memory (5 minutes).
 */
export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!login.trim() || !password) return setProblem("Enter your username or email and your password.");
    setProblem(null);
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<LoginAnswer>("auth/login", { method: "POST", body: { login: login.trim(), password } });
      setPassword("");
      if (answer.signed_in) onSignedIn();
      else if (answer.mfa_token) setMfaToken(answer.mfa_token);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    // 6 digits from the app, or a recovery code (xxxxx-xxxxx).
    if (!/^\d{6}$/.test(code.trim()) && !/^[a-z0-9]{5}-[a-z0-9]{5}$/i.test(code.trim())) {
      return setProblem("Enter the 6-digit code from your app, or a recovery code (xxxxx-xxxxx).");
    }
    setProblem(null);
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<LoginAnswer>("auth/login/mfa", { method: "POST", body: { mfa_token: mfaToken, code: code.trim() } });
      if (answer.signed_in) onSignedIn();
    } catch (err) {
      // The step is over (5 minutes, or the password changed): start again from the password.
      if (err instanceof StaffError && err.code === "mfa_step_expired") setMfaToken(null);
      setError(err);
    } finally {
      setCode("");
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-4">
      <h1 className="text-section-title font-bold">Sign in</h1>
      {mfaToken === null ? (
        <form className="flex flex-col gap-4" onSubmit={submitPassword} noValidate>
          <Labelled id="login" label="Username or email">
            <input id="login" className={inputClass} autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} required />
          </Labelled>
          <Labelled id="password" label="Password">
            <input
              id="password"
              type="password"
              className={inputClass}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Labelled>
          {problem && <p className="text-note text-destructive">{problem}</p>}
          <ErrorNote error={error} />
          <Button type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submitCode} noValidate>
          <p className="text-note">Two-step sign-in is on for this account.</p>
          <Labelled id="code" label="Code" hint="From your authenticator app, or one of your recovery codes.">
            <input id="code" className={inputClass} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required />
          </Labelled>
          {problem && <p className="text-note text-destructive">{problem}</p>}
          <ErrorNote error={error} />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Checking…" : "Continue"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setMfaToken(null)} disabled={busy}>
              Start again
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
