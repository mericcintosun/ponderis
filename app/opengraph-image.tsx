import { ImageResponse } from "next/og";

export const alt = "Ponderis: price a validator collusion on any Bittensor subnet";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// ImageResponse cannot read CSS variables, so the IDENTITY.md key-block hexes live here.
const C = { ground: "#0e1a12", surface: "#142418", line: "#2c4633", ink: "#ecf2e8", coral: "#ef6a4d", gold: "#d9a441" };

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: `radial-gradient(circle at 85% 0%, rgba(239,106,77,0.30), ${C.ground} 60%)`,
          color: C.ink,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 28, background: C.surface, border: `2px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 34, height: 4, background: C.gold, transform: "rotate(-12deg)" }} />
          </div>
          <div style={{ fontSize: 44, fontFamily: "serif" }}>Ponderis</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 68, lineHeight: 1.08, fontFamily: "serif", maxWidth: 980 }}>
            How much stake does it take to rig your subnet?
          </div>
          <div style={{ fontSize: 28, color: C.gold, maxWidth: 960 }}>
            Yuma Consensus replayed on live finney weights, checked against the chain, priced per coalition.
          </div>
        </div>
        <div style={{ display: "flex", height: 3, background: C.coral, width: 220 }} />
      </div>
    ),
    size
  );
}
