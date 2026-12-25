import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/preview")({
  component: () => null,
  beforeLoad: () => {
    throw redirect({ to: "/features" });
  },
});
