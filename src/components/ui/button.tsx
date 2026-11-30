import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold",
    "transition-[background-color,border-color,color,transform,opacity] duration-150",
    "select-none active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-40",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-white shadow-card hover:bg-accent-hover focus-visible:bg-accent-hover",
        secondary:
          "bg-elevated text-fg border border-line hover:border-[#3a3a42] hover:bg-[#232329]",
        outline:
          "border border-line bg-transparent text-fg hover:bg-elevated hover:border-[#3a3a42]",
        ghost: "bg-transparent text-muted hover:bg-elevated hover:text-fg",
        danger: "bg-error/15 text-error border border-error/30 hover:bg-error/25",
      },
      size: {
        sm: "h-9 rounded-control px-3 text-[13px]",
        md: "h-11 rounded-control px-4 text-sm",
        lg: "h-12 rounded-control px-5 text-[15px]",
        icon: "size-11 rounded-control",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
