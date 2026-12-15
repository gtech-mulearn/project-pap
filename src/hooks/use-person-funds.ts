"use client";

import { useQuery } from "@tanstack/react-query";
import { personFundsQuery } from "@/lib/person";

/** The fund positions of a person's seat; null while the API says funds are not added. */
export function usePersonFunds(slug: string) {
  return useQuery(personFundsQuery(slug));
}
