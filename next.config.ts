import fs from "fs";
import path from "path";
import type { NextConfig } from "next";

// Uploaded brand images (public/brand/*.png) are listed once, at build time, so that
// components can choose between an uploaded image and its SVG fallback without touching
// the file system at request time (public/ is not readable inside a serverless function).
const brandDir = path.join(process.cwd(), "public", "brand");
const brandFiles = fs.existsSync(brandDir)
  ? fs
      .readdirSync(brandDir)
      .filter((f) => f.endsWith(".png"))
      .map((f) => f.slice(0, -4))
  : [];

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BRAND_FILES: brandFiles.join(",") },
  // The server live read (app/api/subnets/[netuid]/live) loads @polkadot/api from
  // node_modules at runtime instead of bundling it, which keeps its wasm crypto intact.
  serverExternalPackages: ["@polkadot/api"],
  // See build/octal-safe-loader.cjs: keeps the minifier from emitting an octal escape in a
  // template literal inside the sr25519 code, which broke the browser chunk on parse.
  webpack(config) {
    config.module.rules.push({
      test: /[\\/]node_modules[\\/](@scure[\\/]sr25519|@polkadot[\\/]util-crypto)[\\/].*\.(m?js|cjs)$/,
      use: [{ loader: path.join(process.cwd(), "build", "octal-safe-loader.cjs") }],
    });
    return config;
  },
  // Baseline response headers. No CSP yet: the polkadot wasm, the wss: reads and Next's
  // inline scripts need a tested policy first (see SECURITY.md and HANDOFF.md).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
