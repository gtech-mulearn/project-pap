"use client";

import type { ReactNode } from "react";
import { addMessages } from "@/lib/i18n";
import messages from "@/messages/ml.json";

addMessages("ml", messages);

export default function MalayalamMessages({ children }: { children: ReactNode }) {
  return children;
}
