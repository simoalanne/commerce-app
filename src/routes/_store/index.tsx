import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_store/")({ component: () => <p>Home</p> });
