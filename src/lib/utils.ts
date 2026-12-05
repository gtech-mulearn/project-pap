/**
 * Joins class names, skipping false, null and undefined: cn("a", isOn && "b", className).
 * Replaced by shadcn's cn (clsx + tailwind-merge) in the shadcn setup PR. Until then, conflicting classes are not
 * merged: a later class does not remove an earlier one.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
