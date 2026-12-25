import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/showcase")({
  component: () => null,
  beforeLoad: () => {
    throw redirect({ to: "/features" });
  },
});
