import { cva } from "class-variance-authority";
import { cn } from "cn";
import type { ReactNode } from "react";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
  {
    variants: {
      variant: {
        accent: "bg-accent/20 text-accent",
        gold: "bg-gold/20 text-gold",
        outline: "border border-border bg-surface text-text-muted",
        success: "bg-success/20 text-success",
        secondary: "bg-secondary text-secondary-foreground",
      },
    },
    defaultVariants: {
      variant: "outline",
    },
  }
);

type BadgeProps = {
  variant?: "accent" | "gold" | "outline" | "success" | "secondary";
  className?: string;
  children?: ReactNode;
};

function Badge({ variant = "outline", className, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}

export { Badge, badgeVariants };

