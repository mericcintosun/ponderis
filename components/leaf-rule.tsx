import { cn } from "@/lib/utils";

/** Thin gold rule with a leaf curve in the middle: the conservatory section divider. */
export function LeafRule({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 16"
      preserveAspectRatio="none"
      className={cn("h-4 w-full text-gold", className)}
      fill="none"
    >
      <path d="M0 8 H100" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
      <path d="M140 8 H240" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
      <path d="M102 8 C110 1 126 1 138 8 C126 15 110 15 102 8 Z" stroke="currentColor" strokeWidth="1" />
      <path d="M104 8 H136" stroke="currentColor" strokeOpacity="0.6" strokeWidth="0.75" />
    </svg>
  );
}
