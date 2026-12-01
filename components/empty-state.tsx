import Link from "next/link";
import { LeafRule } from "@/components/leaf-rule";
import { SceneSlot } from "@/components/scene-slot";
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
    <Card className={cn("grid gap-5 p-6 text-sm sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center", className)}>
      <SceneSlot n={5}
        alt="An empty terracotta pot on a potting bench under a single brass lantern"
        width={560}
        height={560}
        className="w-24 rounded-md border border-border sm:w-32"
      />
      <div className="space-y-3">
        <h2 className="text-2xl leading-tight">{title}</h2>
        <LeafRule className="max-w-[12rem]" />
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
      </div>
    </Card>
  );
}
