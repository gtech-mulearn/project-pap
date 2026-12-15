import type { SelectedTerms, TermGroup, TermId } from "@/lib/mock-data.types";

export type TermState = {
  terms: SelectedTerms;
  setTerm: (group: TermGroup, id: TermId) => void;
};
