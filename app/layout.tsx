import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { AppRail } from "@/components/app-rail";
import { Button } from "@/components/ui/button";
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen antialiased">
        <AppRail />
        <main className="min-h-screen px-4 pb-28 pt-6 md:ml-64 md:px-10 md:pb-16 md:pt-10">
          <div className="mx-auto max-w-6xl">{children}</div>
          <footer className="mx-auto mt-16 flex max-w-6xl flex-col gap-2 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[68ch]">
              Read-only. Ponderis reads Bittensor finney over a public RPC, asks for no wallet and stores runs only in
              this browser.
            </p>
            <Button asChild variant="link" className="self-start text-xs sm:self-auto">
              <a href="https://github.com/mericcintosun/ponderis" target="_blank" rel="noopener noreferrer">
                Source
              </a>
            </Button>
          </footer>
        </main>
      </body>
    </html>
  );
}
