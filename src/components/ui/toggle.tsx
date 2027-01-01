"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Toggle as TogglePrimitive } from "radix-ui"
import { cn } from "@/lib/utils"

const toggleVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "rounded-md hover:bg-accent aria-pressed:bg-accent",
        outline: "rounded-md border-2 border-border bg-card hover:bg-accent aria-pressed:bg-accent",
        // V6 term menu option (Figma div.tmenu button): the chosen one is an ink pill.
        option:
          "w-full justify-start rounded-full text-left hover:bg-accent aria-checked:bg-primary aria-checked:text-primary-foreground",
        // V6 term chip (Figma button.chip, 13b): outlined pill; the chosen one is ink.
        chip: "rounded-full border-2 whitespace-normal wrap-anywhere border-border bg-card hover:bg-accent data-[state=on]:bg-primary data-[state=on]:text-primary-foreground",
        // V6 status legend key (Figma button.lg, 13b): a swatch and a label; the chosen one is underlined.
        legend: "rounded-xs text-left whitespace-normal hover:bg-accent data-[state=on]:underline data-[state=on]:underline-offset-4",
        // V6 glance card (Figma button.gl): lifts on hover and focus; GlanceCard adds the tilt.
        glance:
          "group relative block w-full cursor-pointer whitespace-normal rounded-tile text-left font-normal transition duration-hover hover:-translate-y-1 focus-visible:-translate-y-1 motion-reduce:translate-none motion-reduce:rotate-none",
      },
      size: {
        default: "h-9 min-w-9 px-2 text-chip",
        option: "h-11 px-3 text-row-title",
        chip: "min-h-9.5 px-4 py-1 text-chip",
        legend: "min-h-8 gap-1.5 px-1 text-body",
        tile: "h-44 desk:h-48",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
