"use client";

import { EyeIcon, EyeOffIcon, type LucideIcon } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { inputClass } from "./parts";

/** The card of every screen before the console opens: signing in, a new password, two-step sign-in. */
export function GateCard({ icon: Icon, title, hint, children }: { icon: LucideIcon; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto mt-4 flex w-full max-w-md flex-col gap-5 rounded-md border-2 border-border bg-card p-6 sm:mt-10 sm:p-8">
      <div>
        <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-secondary">
          <Icon aria-hidden className="size-6" />
        </span>
        <h1 className="text-district-name">{title}</h1>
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
      <Button type="button" variant="ghost" size="back" className="absolute top-1 right-1 size-8 p-0" aria-label={shown ? "Hide password" : "Show password"} aria-controls={id} onClick={() => setShown(!shown)}>
        {shown ? <EyeOffIcon aria-hidden className="size-4" /> : <EyeIcon aria-hidden className="size-4" />}
      </Button>
    </div>
  );
}
