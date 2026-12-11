import * as React from "react"

import { cn } from "@/lib/utils"

interface FormSectionProps extends React.ComponentProps<"section"> {
  title: string
  description?: string
  icon?: React.ReactNode
}

/**
 * Grouped section container for forms, providing clear visual hierarchy
 * between section headers, field labels, and interactive inputs.
 */
function FormSection({
  title,
  description,
  icon,
  children,
  className,
  ...props
}: FormSectionProps) {
  return (
    <section
      data-slot="form-section"
      className={cn(
        "rounded-xl border border-border/80 bg-card overflow-hidden shadow-[0_1px_2px_0_rgb(0_0_0/0.02)]",
        className
      )}
      {...props}
    >
      <div className="flex items-start gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[#efeed8] dark:bg-[#2a2233] border-b border-border/60">
        {icon && (
          <div className="w-7 h-7 rounded-lg bg-white/80 dark:bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            {icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 leading-tight">
            {title}
          </h3>
          {description && (
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 leading-snug">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="p-3.5 sm:p-4">{children}</div>
    </section>
  )
}

export { FormSection }
