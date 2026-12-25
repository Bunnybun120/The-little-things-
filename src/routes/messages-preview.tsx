import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/messages-preview")({
  component: () => null,
  beforeLoad: () => {
    throw redirect({ to: "/messages" });
  },
});
