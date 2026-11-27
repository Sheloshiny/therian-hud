"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface SeparatorProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: "horizontal" | "vertical"
  decorative?: boolean
  className?: string
}

export const Separator = React.forwardRef<
  HTMLHRElement,
  SeparatorProps
>(({ className, orientation = "horizontal", decorative = false, ...props }, ref) => (
  <hr
    ref={ref}
    role={decorative ? "none" : "separator"}
    orientation={orientation}
    aria-orientation={orientation}
    className={cn(
      "border-t bg-border",
      orientation === "horizontal" ? "w-full" : "h-full",
      className,
    )}
    {...props}
  />
))
Separator.displayName = "Separator"
