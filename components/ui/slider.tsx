import * as React from "react";
import { cn } from "@/lib/utils";

interface SliderProps extends Omit<React.ComponentProps<"input">, "type" | "onChange" | "value"> {
  label: string;
  value: number;
  onValueChange: (v: number) => void;
  format?: (v: number) => string;
  hint?: string;
}

/** Labelled range control in the shadcn form: native input for keyboard and screen readers, conservatory skin. */
function Slider({ label, value, onValueChange, format, hint, className, id, ...props }: SliderProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={inputId} className="font-medium">
          {label}
        </label>
        <span className="tabular-nums text-gold">{format ? format(value) : value}</span>
      </div>
      <input
        id={inputId}
        type="range"
        value={value}
        onChange={(e) => onValueChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-md bg-secondary accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        {...props}
      />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export { Slider };
