import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/messages-preview")({
  beforeLoad: () => {
    throw redirect({ to: "/keeps" });
  },
});
