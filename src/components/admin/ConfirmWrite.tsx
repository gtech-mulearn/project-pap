"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { staff } from "@/lib/staff/client";
import { EffectList, Popup, ReasonAction, withAccepted, type Effect } from "./parts";

/**
 * A pop-up for one POST that needs only a reason: the server's preview (?check=1) with its effects, then the save.
 * `body` is null while a choice in `children` is still open; a new choice starts the reason and preview afresh.
 */
export function ConfirmWrite({
  title,
  description,
  path,
  body,
  label,
  effect,
  saved,
  children,
  onSaved,
  onClose,
}: {
  title: string;
  description: string;
  path: string;
  body: Record<string, string> | null;
  label: string;
  /** What the change does, in words. */
  effect: ReactNode;
  /** The message once it is saved. */
  saved: string;
  children?: ReactNode;
  onSaved?: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [effects, setEffects] = useState<Effect[]>([]);
  const save = useMutation({
    mutationFn: ({ reason, accept }: { reason: string; accept: string[] }) => staff(path, { method: "POST", body: withAccepted({ ...body, reason }, accept) }),
    onSuccess: () => {
      toast.success(saved);
      onClose();
      onSaved?.();
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
  return (
    <Popup title={title} description={description} busy={save.isPending} form={!!children} onClose={onClose}>
      {children}
      {body && (
        <ReasonAction
          key={JSON.stringify(body)}
          label={label}
          busyLabel="Saving…"
          danger
          busy={save.isPending}
          error={save.error}
          onCancel={onClose}
          effect={
            <>
              {effect}
              <EffectList effects={effects} />
            </>
          }
          onPreview={async (reason) => {
            setEffects([]);
            save.reset();
            const answer = await staff<{ effects?: Effect[] } | null>(path, { method: "POST", body: { ...body, reason }, check: true });
            setEffects(answer?.effects ?? []);
            return answer;
          }}
          onSubmit={(reason, accept) => save.mutate({ reason, accept })}
        />
      )}
    </Popup>
  );
}
