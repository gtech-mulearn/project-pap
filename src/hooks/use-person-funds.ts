"use client";

import { useQuery } from "@tanstack/react-query";
import { personFundsQuery } from "@/lib/person/queries";

/** The fund positions of a person's seat, and why any are missing. */
export function usePersonFunds(slug: string) {
  return useQuery(personFundsQuery(slug));
}
