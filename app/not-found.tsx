import type { Metadata } from "next";
import Link from "next/link";
import { LeafRule } from "@/components/leaf-rule";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <Card className="mx-auto flex max-w-xl flex-col items-center gap-4 p-8 text-center">
      <h1 className="text-3xl">Ponderis has no page here</h1>
      <LeafRule className="max-w-[12rem]" />
      <p className="text-sm leading-relaxed text-muted-foreground">
        Netuids run from 0 to 4095. Any of them can be read live from the Subnets page.
      </p>
      <Button asChild variant="outline">
        <Link href="/">Back to the bench</Link>
      </Button>
    </Card>
  );
}
