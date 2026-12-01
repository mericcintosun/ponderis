import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full md:h-9 rounded-md border border-input bg-background/60 px-3 py-1 text-sm text-foreground transition-colors placeholder:text-muted-foreground hover:border-gold/50 focus-visible:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Input };
