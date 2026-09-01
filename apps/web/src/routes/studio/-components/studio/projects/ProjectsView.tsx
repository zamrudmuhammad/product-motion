import { useState } from "react";
import { ProjectFolderList } from "./ProjectFolderList";
import { ProjectGrid } from "./ProjectGrid";
import type { ProjectFolder, ProjectItem } from "./types";

const INITIAL_FOLDERS: ProjectFolder[] = [
	{ id: "f-1", name: "Summer Campaign" },
	{ id: "f-2", name: "Product Launches" },
	{ id: "f-3", name: "Social Media Reels" },
];

const INITIAL_PROJECTS: ProjectItem[] = [
	{
		id: "1",
		title: "Summer Lookbook 2026",
		folderId: "f-1",
		lastModified: "2 mins ago",
		template: "Bento reveal",
		duration: "6s",
		aspectRatio: "9:16",
		starred: true,
	},
	{
		id: "2",
		title: "Sneaker Drop Promo #04",
		folderId: "f-2",
		lastModified: "Yesterday",
		template: "Floating product",
		duration: "8s",
		aspectRatio: "16:9",
		starred: false,
	},
	{
		id: "3",
		title: "Minimalist Watch Showcase",
		folderId: "f-2",
		lastModified: "3 days ago",
		template: "Cinematic zoom",
		duration: "10s",
		aspectRatio: "1:1",
		starred: false,
	},
	{
		id: "4",
		title: "Hoodie Streetwear Teaser",
		folderId: "f-3",
		lastModified: "Last week",
		template: "Typography focus",
		duration: "5s",
		aspectRatio: "9:16",
		starred: false,
	},
	{
		id: "5",
		title: "Quick Promo Draft",
		lastModified: "2 weeks ago",
		template: "Quick loop",
		duration: "4s",
		aspectRatio: "9:16",
		starred: false,
	},
];

export function ProjectsView() {
	const [search, setSearch] = useState("");
	const [selectedFolderId, setSelectedFolderId] = useState<
		string | "all" | "starred"
	>("all");
	const [folders, setFolders] = useState<ProjectFolder[]>(INITIAL_FOLDERS);
	const [projects, setProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);

	const toggleStar = (id: string) => {
		setProjects((prev) =>
			prev.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)),
		);
	};

	const handleCreateFolder = (name: string) => {
		const newFolder: ProjectFolder = {
			id: `f-${Date.now()}`,
			name,
		};
		setFolders((prev) => [...prev, newFolder]);
		setSelectedFolderId(newFolder.id);
	};

	const handleDeleteFolder = (folderId: string, e: React.MouseEvent) => {
		e.stopPropagation();
		setFolders((prev) => prev.filter((f) => f.id !== folderId));
		setProjects((prev) =>
			prev.map((p) =>
				p.folderId === folderId ? { ...p, folderId: undefined } : p,
			),
		);
		if (selectedFolderId === folderId) setSelectedFolderId("all");
	};

	const moveProjectToFolder = (
		projectId: string,
		targetFolderId: string | undefined,
	) => {
		setProjects((prev) =>
			prev.map((p) =>
				p.id === projectId ? { ...p, folderId: targetFolderId } : p,
			),
		);
	};

	return (
		<div className="flex flex-1 overflow-hidden rounded-lg bg-white">
			<ProjectFolderList
				folders={folders}
				projects={projects}
				selectedFolderId={selectedFolderId}
				onSelect={setSelectedFolderId}
				onDelete={handleDeleteFolder}
				onCreate={handleCreateFolder}
			/>
			<ProjectGrid
				folders={folders}
				projects={projects}
				selectedFolderId={selectedFolderId}
				search={search}
				onSearchChange={setSearch}
				onToggleStar={toggleStar}
				onMove={moveProjectToFolder}
			/>
		</div>
	);
}
