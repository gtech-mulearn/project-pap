import { LoadingScreen } from "@/components/api/LoadingScreen";

/** States 01c: shown while a V6 page reads the PAP API. */
export default function Loading() {
  return (
    <>
      {/* Holds the page's place so the footer starts off-screen and does not jump when the page arrives (#126). */}
      <div aria-hidden="true" className="min-h-dvh flex-1" />
      <LoadingScreen />
    </>
  );
}
