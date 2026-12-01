"use client";

import Link from "next/link";
import { ErrorState } from "@/components/error-state";

// Never render error.message: it can carry server internals. The digest is enough for logs.
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <ErrorState
        title="Ponderis hit an error"
        message="This page failed to render. The bench data is unchanged. Try again, or go back to the overview."
        onRetry={reset}
      />
      <Link href="/" className="text-sm text-gold underline decoration-gold/40 underline-offset-4 hover:decoration-gold">
        Back to the bench
      </Link>
    </div>
  );
}
