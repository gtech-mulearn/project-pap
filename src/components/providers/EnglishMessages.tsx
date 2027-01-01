"use client";

import type { ReactNode } from "react";
import { addMessages } from "@/lib/i18n";
import messages from "@/messages/en.json";

addMessages("en", messages);

export default function EnglishMessages({ children }: { children: ReactNode }) {
  return children;
}
