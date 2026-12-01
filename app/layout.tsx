import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { AppRail } from "@/components/app-rail";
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

export const metadata: Metadata = {
  title: { default: "Ponderis: price a collusion before it happens", template: "%s · Ponderis" },
  description:
    "Ponderis replays Yuma Consensus on a Bittensor subnet's live weights in your browser, scores the engine against the chain, and tells you how much validator stake it takes to push one miner into the top ranks.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen antialiased">
        <AppRail />
        <main className="min-h-screen px-4 pb-28 pt-6 md:ml-64 md:px-10 md:pb-16 md:pt-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </body>
    </html>
  );
}
