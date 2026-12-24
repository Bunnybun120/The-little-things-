import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

const nitroOptions =
  process.env["CLOUDFLARE_WORKERS"] === "1"
    ? {
        preset: "cloudflare_module" as const,
        cloudflare: {
          wrangler: { name: "little-things-between-us-review" },
        },
      }
    : {};

export default defineConfig({
  plugins: [
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    nitro(nitroOptions),
    viteReact(),
    tsconfigPaths(),
  ],
  server: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
  },
});
