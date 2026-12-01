"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Never render error.message: it can carry server internals. The digest is enough for logs.
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card role="alert" className="mx-auto max-w-xl space-y-4 p-8 text-center">
      <h1 className="text-3xl">Ponderis hit an error</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        This page failed to render. The bench data is unchanged. Try again, or go back to the overview.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => reset()}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/">Back to the bench</Link>
        </Button>
      </div>
    </Card>
  );
}
