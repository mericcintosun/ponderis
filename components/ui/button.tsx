import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Conservatory controls: soft 0.375rem corners, warm coral only for the one primary
// action, gold focus light, deep-green fills for tool actions.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[background-color,border-color,color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--ink)_30%,transparent)] hover:bg-[color-mix(in_oklab,var(--coral)_88%,var(--ink))]",
        secondary:
          "border border-gold/50 bg-secondary text-secondary-foreground hover:border-gold hover:bg-[color-mix(in_oklab,var(--deep)_80%,var(--gold))]",
        outline: "border border-border bg-transparent text-foreground hover:border-gold/60 hover:bg-secondary",
        ghost: "text-muted-foreground hover:bg-secondary hover:text-foreground",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "h-auto px-0 text-gold underline decoration-gold/40 underline-offset-4 hover:decoration-gold",
      },
      size: {
        // 44 px touch targets below md, the compact desktop sizes from md up.
        default: "h-11 px-4 py-2 md:h-9",
        sm: "h-11 px-3 text-xs md:h-8",
        lg: "h-11 px-6 text-base",
        icon: "size-11 md:size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
