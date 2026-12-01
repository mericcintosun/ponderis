import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * The one empty surface: what is missing, why, and one link to the next useful step.
 * `onAction` is for client callers whose CTA should act in place (the link still carries
 * a real href, so the page works with JavaScript off).
 */
export function EmptyState({
  title,
  body,
  href,
  cta,
  onAction,
  className,
}: {
  title: string;
  body: string;
  href: string;
  cta: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <Card className={cn("space-y-3 p-6 text-sm", className)}>
      <h2 className="text-2xl">{title}</h2>
      <p className="max-w-[68ch] leading-relaxed text-muted-foreground">{body}</p>
      <Button asChild variant="secondary">
        <Link
          href={href}
          onClick={
            onAction
              ? (e) => {
                  e.preventDefault();
                  onAction();
                }
              : undefined
          }
        >
          {cta}
        </Link>
      </Button>
    </Card>
  );
}
