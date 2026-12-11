"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface LabelProps extends React.ComponentProps<"label"> {
  required?: boolean
  optional?: boolean
}

function Label({ className, required, optional, children, ...props }: LabelProps) {
  return (
    <label
      data-slot="label"
      className={cn(
        "inline-flex flex-wrap items-center gap-1.5 text-[13px] leading-snug font-semibold tracking-[0.01em] text-zinc-700 dark:text-zinc-300 select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      {required && (
        <span
          className="text-destructive font-bold leading-none"
          aria-hidden="true"
        >
          *
        </span>
      )}
      {optional && (
        <span className="text-[11px] font-normal text-muted-foreground leading-none">
          (Optional)
        </span>
      )}
    </label>
  )
}

export { Label }
