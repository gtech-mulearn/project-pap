import { create } from "zustand";
import { CURRENT_TERMS } from "@/lib/mock-data";
import type { TermState } from "./term-store.types";

/** The terms chosen in the district's term menu (Figma 04a); every page opened from here reads them. */
export const useTermStore = create<TermState>()((set) => ({
  terms: CURRENT_TERMS,
  setTerm: (group, id) => set((state) => ({ terms: { ...state.terms, [group]: id } })),
}));
