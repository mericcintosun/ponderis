"use client";

import { LeafRule } from "@/components/leaf-rule";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * The one error surface: a title, a plain message, and a "Try again" button wired to the
 * caller's retry. Never pass raw error text from a server or provider as the message.
 */
export function ErrorState({
  title,
  message,
  onRetry,
  className,
}: {
  title: string;
  message: string;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <Card role="alert" className={cn("space-y-3 border-bad/60 p-5 text-sm", className)}>
      <p className="font-display text-2xl text-bad">{title}</p>
      <LeafRule className="max-w-[12rem]" />
      <p className="max-w-[68ch] break-words leading-relaxed text-muted-foreground">{message}</p>
      <Button variant="secondary" onClick={() => onRetry()}>
        Try again
      </Button>
    </Card>
  );
}
