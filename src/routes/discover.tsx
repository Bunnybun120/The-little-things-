import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Backwards-compatible entry point for the discovery directory.
 * The directory now lives at /features; keep older bookmarks and links working.
 */
export const Route = createFileRoute("/discover")({
  beforeLoad: () => {
    throw redirect({ to: "/features" });
  },
});
