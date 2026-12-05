import { createFileRoute } from "@tanstack/react-router";

import { StudioPage } from "./studio/-components/studio/StudioPage";

export const Route = createFileRoute("/")({
	component: StudioPage,
});
