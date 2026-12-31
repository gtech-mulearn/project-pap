import type en from "@/messages/en.json";
import type shared from "@/messages/shared.json";

export type Lang = "en" | "ml";

/** Every key of the English texts; English is the source language. */
export type MessageKey = keyof typeof en | keyof typeof shared.en;

export type Messages = Record<MessageKey, string>;

export type MessageVars = Record<string, string | number>;
