import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full border-2 border-border text-badge [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-secondary px-3 py-0.5 text-secondary-foreground",
        // V6 live tag: "PILOT · LIVE NOW"
        live: "h-11 bg-live px-4 text-live-foreground shadow-hard-xs",
        // V6 party chip (Figma span.party): short name on the alliance fill; the fill comes from the caller.
        party: "border-0 px-2 py-0.5 text-xs font-bold",
        // V6 status badge (Figma span.badge, 13b): status fill and text from the caller, with a dot.
        status: "gap-1.5 border-0 px-2.5 py-0.5",
        // V6 category tag (Figma span.cat, 13b): cream, 8px corners, small caps.
        category: "rounded-xs border-0 bg-secondary px-2 py-1 text-caption font-bold text-foreground uppercase",
        // V6 source type tag (Figma span.stype, 13e): ink pill, white bold text.
        ola: "border-0 bg-foreground px-2.5 py-1 text-xs font-bold text-background",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
