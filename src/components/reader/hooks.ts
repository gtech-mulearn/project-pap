"use client";

import { useQuery } from "@tanstack/react-query";
import { reader, type ReaderMe, type ReaderSettings } from "@/lib/reader";

export const SETTINGS_KEY = ["reader", "settings"] as const;
export const ME_KEY = ["reader", "me"] as const;

/** Which forms to show (§25). An error (503 when the server has readers off) hides them all. */
export function useReaderSettings() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => reader<ReaderSettings>("settings"),
    staleTime: 60_000,
    retry: false,
  });
}

export function useReaderMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: () => reader<ReaderMe>("me"),
    staleTime: 60_000,
    retry: false,
  });
}

/** True when this feature's form may be shown. */
export function useFeature(feature: keyof ReaderSettings["features"]) {
  const { data } = useReaderSettings();
  return !!data?.open && data.features[feature];
}
