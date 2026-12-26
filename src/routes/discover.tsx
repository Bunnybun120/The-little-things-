import { createFileRoute, redirect } from "@tanstack/react-router";

/** Discovery is its own destination, separate from the Explore feature guide. */
export const Route = createFileRoute("/discover")({
  beforeLoad: () => {
    throw redirect({ to: "/people" });
  },
});
