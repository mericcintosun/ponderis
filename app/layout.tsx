import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { AppRail } from "@/components/app-rail";
import { Button } from "@/components/ui/button";
import { getAdapter } from "@/lib/adapter";
import "./globals.css";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-instrument-serif",
});

const body = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-instrument-sans",
});

const title = "Ponderis: price collusion before it happens";
const description =
  "Replay Yuma Consensus on a live Bittensor subnet and see how much validator stake it takes to rig miner rankings. No install, no key.";

export const metadata: Metadata = {
  metadataBase: new URL("https://ponderis.vercel.app"),
  title: { default: title, template: "%s | Ponderis" },
  description,
  // The image comes from app/opengraph-image.tsx; metadataBase makes its URL absolute.
  openGraph: { title, description, type: "website", url: "/" },
  twitter: { card: "summary_large_image", title, description },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The cheapest takeover on the bench (lowest non-empty price.shareOfTotal, the same rule as
  // app/page.tsx). It drives the rail line and the magnetic CTA's pull strength.
  const summaries = await getAdapter().listSubnets();
  const priced = summaries.filter((s) => s.price.coalition.length > 0);
  const low = priced.length > 0 ? priced.reduce((a, b) => (b.price.shareOfTotal < a.price.shareOfTotal ? b : a)) : null;
  const cheapest = low ? { netuid: low.netuid, share: low.price.shareOfTotal } : null;

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen antialiased">
        <AppRail cheapest={cheapest} />
        <main className="min-h-screen px-4 pb-28 pt-6 md:ml-64 md:px-10 md:pb-16 md:pt-10">
          <div className="mx-auto max-w-6xl">{children}</div>
          <footer className="mx-auto mt-16 flex max-w-6xl flex-col gap-2 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[68ch]">Read-only: Ponderis reads finney over a public RPC and keeps runs in this browser.</p>
            <div className="flex flex-wrap items-center gap-x-5">
              <Button asChild variant="link" className="text-xs">
                <a href="https://github.com/mericcintosun/ponderis" target="_blank" rel="noopener noreferrer">
                  Source
                </a>
              </Button>
              <Button asChild variant="link" className="text-xs">
                <a
                  href="https://www.hackquest.io/hackathons/2026-Bittensor-Global-Hackathon"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  2026 Bittensor Global Hackathon
                </a>
              </Button>
            </div>
          </footer>
        </main>
      </body>
    </html>
  );
}
