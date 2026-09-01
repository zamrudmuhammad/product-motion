import { createFileRoute } from "@tanstack/react-router";
import { getSession } from "../lib/auth";
import { HomePage } from "./-components/home/HomePage";

export const Route = createFileRoute("/")({
	loader: () => getSession(),
	component: HomePage,
});
