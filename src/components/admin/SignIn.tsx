"use client";

import { LogInIcon, SmartphoneIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";
import { StaffError, staff, type Me } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { GateCard, PasswordInput, Problem } from "./GateCard";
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
    // 6 digits from the app (some apps show them as "123 456"), or a recovery code (xxxxx-xxxxx).
    const typed = code.replace(/\s/g, "");
    if (!/^\d{6}$/.test(typed) && !/^[a-z0-9]{5}-[a-z0-9]{5}$/i.test(typed)) {
      return setProblem("Enter the 6-digit code from your app, or a recovery code (xxxxx-xxxxx).");
    }
    setProblem(null);
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<LoginAnswer>("auth/login/mfa", { method: "POST", body: { mfa_token: mfaToken, code: typed } });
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

  return mfaToken === null ? (
    <GateCard icon={LogInIcon} title="Sign in" hint="For PAP staff. An admin gives you your account.">
      <form className="flex flex-col gap-4" onSubmit={submitPassword} noValidate>
        <Labelled id="login" label="Username or email">
          <input id="login" className={inputClass} autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} value={login} onChange={(e) => (setLogin(e.target.value), setProblem(null))} required />
        </Labelled>
        <Labelled id="password" label="Password">
          <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e) => (setPassword(e.target.value), setProblem(null))} required />
        </Labelled>
        <Problem>{problem}</Problem>
        <ErrorNote error={error} />
        <Button type="submit" size="wide" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <p className="text-row-meta text-muted-foreground">Forgot your password? Ask an admin to reset it.</p>
      </form>
    </GateCard>
  ) : (
    <GateCard icon={SmartphoneIcon} title="Enter your code" hint="Open your authenticator app and type the 6 digits it shows for PAP.">
      <form className="flex flex-col gap-4" onSubmit={submitCode} noValidate>
        <Labelled id="code" label="Code" hint="Lost your phone? Type one of your recovery codes instead.">
          <input id="code" className={cn(inputClass, "h-12 text-center text-section-title tracking-widest")} autoFocus autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} value={code} onChange={(e) => (setCode(e.target.value), setProblem(null))} required />
        </Labelled>
        <Problem>{problem}</Problem>
        <ErrorNote error={error} />
        <Button type="submit" size="wide" disabled={busy}>
          {busy ? "Checking…" : "Continue"}
        </Button>
        <Button type="button" variant="ghost" size="back" className="h-10 self-center px-4" onClick={() => (setMfaToken(null), setProblem(null), setError(null))} disabled={busy}>
          Start again
        </Button>
      </form>
    </GateCard>
  );
}
