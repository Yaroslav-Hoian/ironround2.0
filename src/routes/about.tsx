import { createFileRoute, redirect } from "@tanstack/react-router";

/** The site is a single page now; old links land on the matching section. */
export const Route = createFileRoute("/about")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "about", replace: true });
  },
});
