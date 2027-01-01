import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

// A deliberately small Vite surface for the isolated ProfileBuilder smoke fixture.
// The production app's TanStack Start/Nitro plugins are not needed for this component test.
export default defineConfig({
  plugins: [tailwindcss(), viteReact(), tsconfigPaths()],
  server: {
    host: "127.0.0.1",
    port: 4174,
    strictPort: true,
  },
});
