/** Figma "Verify mark": dashed 18 px circle with "?" — a figure awaiting verification. */
export function VerifyMark() {
  return (
    <span
      aria-hidden
      className="font-latin flex size-[18px] shrink-0 items-center justify-center overflow-hidden rounded-[9px] border-[1.5px] border-dashed border-muted-foreground text-[11px] leading-[20px] font-bold text-muted-foreground"
    >
      ?
    </span>
  );
}
