"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui";
import type { ToastMessage } from "@/lib/toast";

/** Shows each message once. Its effect runs after the Toaster's own, which must be listening first. */
export function ToastList({ messages }: { messages: ToastMessage[] }) {
  const shown = useRef(0);
  useEffect(() => {
    for (const { text, type } of messages.slice(shown.current)) (type === "success" ? toast.success : toast)(text);
    shown.current = messages.length;
  }, [messages]);
  return <Toaster position="bottom-center" />;
}
