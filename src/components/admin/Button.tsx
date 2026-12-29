import type { ComponentProps } from "react";
import { Button as BaseButton } from "@/components/ui";
import { cn } from "@/lib/utils";

const SIZES = {
  /** Page and form actions. */
  md: "h-control px-3.5",
  /** Inside a table row, a panel or a bar. */
  sm: "h-control-sm gap-1.5 px-2.5",
  /** An icon alone; always give it an `aria-label`. */
  icon: "size-control-sm p-0",
  /** The one action of a sign-in card. */
  wide: "h-control w-full px-3.5",
};

const VARIANTS = {
  default: "",
  outline: "border border-input hover:bg-accent",
  ghost: "hover:bg-secondary",
  /** Takes something away; the pop-up it opens still asks for a reason. */
  danger: "border border-input text-destructive hover:border-destructive hover:bg-card",
};

/**
 * The one button of the staff console. `default` is the page's main action (one per area), `outline` the others,
 * `ghost` the quiet ones. Height, padding and corners come from here only.
 */
export function Button({ size = "md", variant = "default", className, ...props }: Omit<ComponentProps<typeof BaseButton>, "size" | "variant"> & { size?: keyof typeof SIZES; variant?: keyof typeof VARIANTS }) {
  return <BaseButton variant={variant === "danger" ? "outline" : variant} className={cn("rounded-sm text-button", VARIANTS[variant], SIZES[size], className)} {...props} />;
}
