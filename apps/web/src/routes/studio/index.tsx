import { createFileRoute } from "@tanstack/react-router";

import { StudioPage } from "./-components/studio/StudioPage";

export const Route = createFileRoute("/studio/")({
	component: StudioPage,
});
