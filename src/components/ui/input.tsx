import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-control border border-line bg-surface px-3 text-sm text-fg",
        "placeholder:text-muted/70",
        "transition-colors duration-150 hover:border-[#3a3a42]",
        "focus:border-accent/60 focus:bg-elevated focus:outline-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
