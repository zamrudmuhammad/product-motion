import {
	Folder,
	FolderOpen,
	FolderPlus,
	Star,
	Trash,
} from "@phosphor-icons/react";
import { useState } from "react";
import { CreateFolderDialog } from "./CreateFolderDialog";
import type { ProjectFolder, ProjectItem } from "./types";

export function ProjectFolderList({
	folders,
	projects,
	selectedFolderId,
	onSelect,
	onDelete,
	onCreate,
}: {
	folders: ProjectFolder[];
	projects: ProjectItem[];
	selectedFolderId: string | "all" | "starred";
	onSelect: (id: string | "all" | "starred") => void;
	onDelete: (id: string, e: React.MouseEvent) => void;
	onCreate: (name: string) => void;
}) {
	const [isCreating, setIsCreating] = useState(false);

	return (
		<aside className="flex w-52 shrink-0 flex-col border-r border-border/40 bg-muted/20 p-4">
			<div className="mb-3 flex items-center justify-between">
				<span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
					Folders
				</span>
				<button
					type="button"
					onClick={() => setIsCreating(true)}
					title="New folder"
					className="flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
				>
					<FolderPlus className="size-4" />
				</button>
			</div>

			{isCreating && (
				<CreateFolderDialog
					onCreate={(name) => {
						onCreate(name);
						setIsCreating(false);
					}}
					onCancel={() => setIsCreating(false)}
				/>
			)}

			<div className="space-y-0.5 overflow-y-auto">
				<button
					type="button"
					onClick={() => onSelect("all")}
					className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
						selectedFolderId === "all"
							? "bg-black/10 text-foreground font-semibold"
							: "text-muted-foreground hover:bg-muted hover:text-foreground"
					}`}
				>
					<span className="flex items-center gap-2">
						<FolderOpen className="size-4" />
						All Projects
					</span>
					<span className="text-[11px] tabular-nums opacity-70">
						{projects.length}
					</span>
				</button>

				<button
					type="button"
					onClick={() => onSelect("starred")}
					className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
						selectedFolderId === "starred"
							? "bg-black/10 text-foreground font-semibold"
							: "text-muted-foreground hover:bg-muted hover:text-foreground"
					}`}
				>
					<span className="flex items-center gap-2">
						<Star className="size-4 text-amber-500" weight="fill" />
						Starred
					</span>
					<span className="text-[11px] tabular-nums opacity-70">
						{projects.filter((p) => p.starred).length}
					</span>
				</button>

				<div className="my-2 border-t border-border/40" />

				{folders.map((folder) => {
					const count = projects.filter((p) => p.folderId === folder.id).length;
					const isSelected = selectedFolderId === folder.id;

					return (
						<div
							key={folder.id}
							className={`group relative flex items-center rounded-lg text-xs font-medium transition-colors ${
								isSelected
									? "bg-black/10 text-foreground"
									: "text-muted-foreground"
							}`}
						>
							<button
								type="button"
								onClick={() => onSelect(folder.id)}
								className={`flex w-full min-w-0 items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors ${
									isSelected
										? "font-semibold text-foreground"
										: "text-muted-foreground hover:bg-muted hover:text-foreground"
								}`}
								aria-label={`Select folder ${folder.name}`}
							>
								<span className="flex min-w-0 items-center gap-2">
									<Folder className="size-4 shrink-0" />
									<span className="truncate">{folder.name}</span>
								</span>
								<span className="text-[11px] tabular-nums opacity-70">
									{count}
								</span>
							</button>
							<button
								type="button"
								onClick={(e) => onDelete(folder.id, e)}
								className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
								title="Delete folder"
								aria-label="Delete folder"
							>
								<Trash className="size-3" />
							</button>
						</div>
					);
				})}
			</div>
		</aside>
	);
}
