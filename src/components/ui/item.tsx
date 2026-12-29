import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

function ItemGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="list" data-slot="item-group" className={cn("flex flex-col", className)} {...props} />
}

const itemVariants = cva("group/item flex items-center transition-colors", {
  variants: {
    variant: {
      default: "bg-transparent",
      // V6 row (Figma a.row): white, 1px line border, 16px corners.
      row: "rounded-md border border-line bg-card hover:bg-accent",
      // V6 ladder rung (Figma a.rung): white, 2px ink border, 64px tall.
      rung: "h-16 shrink-0 rounded-md border-2 border-border bg-card",
    },
    size: {
      default: "gap-4 p-4",
      row: "gap-3 py-3.25 pr-3.75 pl-3.75",
      rung: "gap-2.5 pr-4 pl-2.5",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
})

function Item({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp
      data-slot="item"
      data-variant={variant}
      data-size={size}
      className={cn(itemVariants({ variant, size, className }))}
      {...props}
    />
  )
}

const itemMediaVariants = cva("flex shrink-0 items-center justify-center [&_svg]:pointer-events-none", {
  variants: {
    variant: {
      default: "bg-transparent",
      // V6 icon chip (Figma span.ic): 38px, cream, 12px corners.
      chip: "size-9.5 rounded-sm bg-secondary",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

function ItemMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
  return (
    <div
      data-slot="item-media"
      data-variant={variant}
      className={cn(itemMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-content" className={cn("flex min-w-0 flex-1 flex-col gap-1", className)} {...props} />
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-title" className={cn("text-row-title wrap-anywhere", className)} {...props} />
}

function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p data-slot="item-description" className={cn("text-row-meta text-muted-foreground", className)} {...props} />
  )
}

function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-actions" className={cn("flex items-center gap-2", className)} {...props} />
}

export { Item, ItemMedia, ItemContent, ItemActions, ItemGroup, ItemTitle, ItemDescription }
