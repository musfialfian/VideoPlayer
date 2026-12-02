import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeProps = React.ComponentProps<"span"> & {
  tone?: "default" | "accent" | "gold" | "outline" | "success";
};

export function Badge({ className, tone = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-5",
        tone === "default" && "bg-elevated text-muted",
        tone === "accent" && "bg-accent/15 text-[#ff6b78]",
        tone === "gold" && "bg-gold/15 text-gold",
        tone === "outline" && "border border-line text-muted",
        tone === "success" && "bg-success/15 text-success",
        className,
      )}
      {...props}
    />
  );
}
