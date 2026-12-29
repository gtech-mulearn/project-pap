"use client";

import { EyeIcon, EyeOffIcon, type LucideIcon } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "./Button";
import { cn } from "@/lib/utils";
import { inputClass } from "./parts";

/** The card of every screen before the console opens: signing in, a new password, two-step sign-in. */
export function GateCard({ icon: Icon, title, hint, children }: { icon: LucideIcon; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto mt-4 flex w-full max-w-sm flex-col gap-4 rounded-md border border-border bg-card p-4 sm:mt-14 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-page-title">
          <Icon aria-hidden className="size-4 shrink-0" />
          {title}
        </h1>
        {hint && <p className="mt-1 text-note text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** What went wrong with the typed values, before anything is sent. */
export const Problem = ({ children }: { children: ReactNode }) =>
  children ? (
    <p role="alert" className="text-note text-destructive">
      {children}
    </p>
  ) : null;

/** A password box with a button that shows what was typed. */
export function PasswordInput({ id, className, ...props }: ComponentProps<"input"> & { id: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={shown ? "text" : "password"} className={cn(inputClass, "pr-12", className)} {...props} />
      <Button size="icon" type="button" variant="ghost" className="absolute top-0.75 right-0.75" aria-label={shown ? "Hide password" : "Show password"} aria-controls={id} onClick={() => setShown(!shown)}>
        {shown ? <EyeOffIcon aria-hidden className="size-4" /> : <EyeIcon aria-hidden className="size-4" />}
      </Button>
    </div>
  );
}
