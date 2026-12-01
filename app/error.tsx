"use client";

import Link from "next/link";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";

// Never render error.message: it can carry server internals. The digest is enough for logs.
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <ErrorState
        title="Ponderis hit an error"
        message="This page failed to render. The bench data is unchanged. Try again, or go back to the overview."
        onRetry={reset}
      />
      <Button asChild variant="link" className="text-sm">
        <Link href="/">Back to the bench</Link>
      </Button>
    </div>
  );
}
