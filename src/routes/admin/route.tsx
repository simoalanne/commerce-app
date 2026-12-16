import { createFileRoute, Outlet } from "@tanstack/react-router";

// Nothing in the admin is worth rendering on the server: it is behind sign-in
// and not indexed.
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Admin" }, { name: "robots", content: "noindex" }] }),
  component: Outlet,
});
