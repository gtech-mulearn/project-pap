"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { TOAST_EVENT, type ToastMessage } from "@/lib/toast";

// A failed download loses the message only, never the page.
const ToastList = dynamic(
  () =>
    import("./ToastList").then(
      (m) => m.ToastList,
      () => () => null,
    ),
  { ssr: false },
);

/** The toasts of a public page (lib/toast): nothing is loaded until the first one. */
export function Toasts() {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const add = (event: Event) => setMessages((all) => [...all, (event as CustomEvent<ToastMessage>).detail]);
    window.addEventListener(TOAST_EVENT, add);
    return () => window.removeEventListener(TOAST_EVENT, add);
  }, []);

  return messages.length > 0 && <ToastList messages={messages} />;
}
