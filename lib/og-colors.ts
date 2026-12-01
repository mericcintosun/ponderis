// Mirrors the tokens in app/globals.css (IDENTITY.md key block). ImageResponse cannot
// read CSS variables, so the Open Graph card takes its colors from here. Keep in sync.
export const OG_COLORS = {
  ground: "#0e1a12",
  surface: "#142418",
  line: "#2c4633",
  ink: "#ecf2e8",
  coral: "#ef6a4d",
  gold: "#d9a441",
  /** coral at 30 percent alpha, for the single radial glow */
  coralGlow: "rgba(239,106,77,0.30)",
} as const;
