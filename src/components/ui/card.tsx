import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const cardVariants = cva(
  "flex flex-col rounded-panel border-2 border-border bg-card text-card-foreground",
  {
    variants: {
      tone: {
        solid: "",
        dashed: "border-dashed",
        raised: "shadow-hard-l",
        // V6 panel (Figma div.panel): 1px line border, no shadow.
        line: "border border-line",
        // V6 glance panel (Figma aside.panel): sky blue, 3px ink border, hard shadow.
        glance: "border-3 bg-glance shadow-hard-l",
        // V6 glance card faces (Figma button.gl, 04b): white front; the back is cream with the hard shadow.
        tile: "justify-end rounded-tile px-3 py-3.5",
        tileBack: "justify-end rounded-tile bg-accent px-3 py-3.5 shadow-hard-m",
      },
    },
    defaultVariants: {
      tone: "solid",
    },
  }
)

function Card({
  className,
  tone,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof cardVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp
      data-slot="card"
      className={cn(cardVariants({ tone }), className)}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("text-row-title", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-note text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="card-content" className={cn("px-5", className)} {...props} />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-5", className)}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  cardVariants,
}
