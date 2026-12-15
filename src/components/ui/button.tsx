import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-bold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border-2 border-border bg-card text-foreground hover:bg-accent",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-foreground underline-offset-4 hover:underline",
        segment:
          "bg-transparent text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground",
        // A picture that is itself the control (Figma 04: "tap the picture").
        plain: "bg-transparent",
      },
      size: {
        default: "h-11 rounded-full px-6 text-button",
        wide: "h-11 w-full rounded-full px-6 text-button",
        icon: "size-12 rounded-full",
        segment: "h-full px-3 text-chip",
        // V6 term pill (Figma button.tbtn): wraps to two lines on a phone.
        pill: "min-h-11 gap-1.5 whitespace-normal rounded-full py-2 pr-4.75 pl-4 text-left text-button shadow-hard-xs",
        fill: "size-full",
        // V6 back pill (Figma button.back, 14): small, beside the breadcrumb.
        back: "h-8 rounded-full px-3 text-row-meta",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
