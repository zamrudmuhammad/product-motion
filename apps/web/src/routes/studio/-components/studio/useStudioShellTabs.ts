import { useState } from "react";
import type { StudioTabId } from "./common/StudioSidebar";

export function useStudioShellTabs() {
	const [activeTab, setActiveTab] = useState<StudioTabId>("editor");
	const [displayTab, setDisplayTab] = useState<StudioTabId>("editor");
	const [fadeState, setFadeState] = useState<"in" | "out">("in");

	const handleSelectTab = (newTab: StudioTabId) => {
		if (newTab === activeTab) return;
		setFadeState("out");
		setActiveTab(newTab);
		setTimeout(() => {
			setDisplayTab(newTab);
			setFadeState("in");
		}, 150);
	};

	return {
		activeTab,
		displayTab,
		fadeState,
		handleSelectTab,
	};
}
