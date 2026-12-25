import { createFileRoute, redirect } from "@tanstack/react-router";

/** The site is a single page now; old links land on the matching section. */
export const Route = createFileRoute("/contact")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "contacts", replace: true });
  },
});
