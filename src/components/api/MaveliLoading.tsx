import { MaveliRunner } from "@/components/art";

/**
 * States 01c · Loading screen and 03a · Search loading (Figma 595:22919, 595:41559): Maveli runs in the middle of an
 * empty page, with the line in both languages as in Figma. Covers the whole screen; fades in after 300 ms, so a fast
 * page never flashes it.
 */
export function MaveliLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-4 pb-12.5 motion-safe:animate-loader-in"
    >
      <MaveliRunner className="w-53.75" />
      <p className="mt-5.25 flex flex-col items-center gap-2.75 text-center">
        <b lang="en" className="text-loader-title text-foreground">
          Loading public records
        </b>
        <span lang="ml" className="text-district-caption text-muted-foreground">
          പൊതുരേഖകൾ ലോഡ് ചെയ്യുന്നു
        </span>
      </p>
    </div>
  );
}
