import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

// The profile-editor browser fixture is a standalone HTML entry point.
// Keep this config deliberately free of TanStack Start/Nitro so Vite serves
// profile-editor-smoke.html directly, without the app server's route handling.
export default defineConfig({
  plugins: [tailwindcss(), viteReact(), tsconfigPaths()],
  server: {
    host: "127.0.0.1",
    port: 4174,
    strictPort: true,
  },
});
