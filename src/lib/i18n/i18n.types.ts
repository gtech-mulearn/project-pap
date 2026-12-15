import type en from "@/messages/en.json";

export type Lang = "en" | "ml";

/** Every key in the English catalogue; English is the source language. */
export type MessageKey = keyof typeof en;

export type Messages = Record<MessageKey, string>;

export type MessageVars = Record<string, string | number>;
