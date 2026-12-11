import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-lg border border-input bg-zinc-50/75 px-3 py-2 text-base font-medium text-foreground shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] transition-[color,background-color,border-color,box-shadow] outline-none placeholder:font-normal placeholder:text-muted-foreground/75 hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 sm:text-sm dark:bg-zinc-900/50 dark:hover:border-zinc-600 dark:focus-visible:bg-zinc-950 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
