export type ToastMessage = { text: string; type?: "success" };

/** Heard by Toasts, in the public layout. */
export const TOAST_EVENT = "pap-toast";

/** Shows a short message at the bottom of a public page. The toast library loads with the first one (#239). */
export function toast(text: string, type?: ToastMessage["type"]) {
  window.dispatchEvent(new CustomEvent<ToastMessage>(TOAST_EVENT, { detail: { text, type } }));
}
