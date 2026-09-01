import {
	Clock,
	FolderOpen,
	MagnifyingGlass,
	Plus,
	Star,
	Trash,
	VideoCamera,
} from "@phosphor-icons/react";
import { Button } from "@product-show/ui/components/button";
import type { ProjectFolder, ProjectItem } from "./types";

export function ProjectGrid({
	folders,
	projects,
	selectedFolderId,
	search,
	onSearchChange,
	onToggleStar,
	onMove,
}: {
	folders: ProjectFolder[];
	projects: ProjectItem[];
	selectedFolderId: string | "all" | "starred";
	search: string;
	onSearchChange: (value: string) => void;
	onToggleStar: (id: string) => void;
	onMove: (projectId: string, folderId: string | undefined) => void;
}) {
	const filtered = projects.filter((p) => {
		const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase());
		if (!matchesSearch) return false;

		if (selectedFolderId === "all") return true;
		if (selectedFolderId === "starred") return p.starred;
		return p.folderId === selectedFolderId;
	});

	const currentFolder = folders.find((f) => f.id === selectedFolderId);

	const headerTitle =
		selectedFolderId === "all"
			? "All Projects"
			: selectedFolderId === "starred"
				? "Starred Projects"
				: currentFolder?.name || "Projects";

	const headerDescription =
		selectedFolderId === "all"
			? "Semua video dan template draft di workspace"
			: selectedFolderId === "starred"
				? "Project favorit yang disematkan"
				: `Folder ${currentFolder?.name} • ${filtered.length} project`;

	return (
		<div className="flex flex-1 flex-col overflow-y-auto p-5">
			<div className="mb-4 flex items-center justify-between border-b border-border/40 pb-3">
				<div>
					<div className="flex items-center gap-2">
						<h2 className="text-base font-semibold text-foreground">
							{headerTitle}
						</h2>
					</div>
					<p className="text-xs text-muted-foreground">{headerDescription}</p>
				</div>
				<Button size="sm" className="gap-1.5">
					<Plus className="size-4" />
					New Project
				</Button>
			</div>

			<div className="mb-4 flex items-center justify-between gap-4">
				<div className="relative max-w-sm flex-1">
					<MagnifyingGlass className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
					<label htmlFor="project-search" className="sr-only">
						Search projects
					</label>
					<input
						id="project-search"
						type="text"
						value={search}
						onChange={(e) => onSearchChange(e.target.value)}
						placeholder="Search in folder..."
						className="h-8 w-full rounded-lg border border-border bg-white pl-8 pr-3 text-xs outline-none focus:border-foreground"
					/>
				</div>
			</div>

			{filtered.length === 0 ? (
				<div className="flex flex-1 flex-col items-center justify-center py-16 text-center text-muted-foreground">
					<FolderOpen className="size-10 stroke-[1.2] opacity-40" />
					<p className="mt-2 text-sm font-medium">
						Belum ada project di folder ini
					</p>
					<p className="text-xs">
						Klik &quot;New Project&quot; untuk mulai membuat draft baru.
					</p>
				</div>
			) : (
				<div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
					{filtered.map((proj) => (
						<div
							key={proj.id}
							className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card p-3.5 transition-[border-color,box-shadow] hover:border-foreground/30 hover:shadow-sm"
						>
							<div>
								<div className="flex items-start justify-between gap-2">
									<div className="flex min-w-0 flex-1 items-center gap-2.5">
										<div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
											<VideoCamera className="size-4" />
										</div>
										<div className="min-w-0 flex-1">
											<h3
												className="truncate text-xs font-semibold text-foreground"
												title={proj.title}
											>
												{proj.title}
											</h3>
											<div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
												<span className="flex items-center gap-1">
													<Clock className="size-3" />
													{proj.lastModified}
												</span>
												<span>•</span>
												<span className="rounded bg-muted px-1 py-0.2 font-mono text-[9px]">
													{proj.aspectRatio}
												</span>
											</div>
										</div>
									</div>

									<button
										type="button"
										onClick={() => onToggleStar(proj.id)}
										className={`shrink-0 rounded p-1 transition-colors ${
											proj.starred
												? "text-amber-500 hover:text-amber-600"
												: "text-muted-foreground/50 hover:text-foreground"
										}`}
										aria-label="Star project"
									>
										<Star
											className="size-3.5"
											weight={proj.starred ? "fill" : "regular"}
										/>
									</button>
								</div>

								<div className="mt-3 flex items-center justify-between border-t border-border/40 pt-2.5 text-[11px]">
									<span className="text-muted-foreground truncate max-w-[140px]">
										{proj.template}
									</span>

									<select
										value={proj.folderId || ""}
										onChange={(e) =>
											onMove(
												proj.id,
												e.target.value ? e.target.value : undefined,
											)
										}
										aria-label="Move to folder"
										className="max-w-[120px] truncate rounded border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground outline-none hover:text-foreground focus:border-foreground"
									>
										<option value="">No folder</option>
										{folders.map((f) => (
											<option key={f.id} value={f.id}>
												📁 {f.name}
											</option>
										))}
									</select>
								</div>
							</div>

							<div className="mt-3 flex items-center gap-1.5">
								<button
									type="button"
									className="flex-1 rounded-md bg-muted py-1.5 text-center text-[11px] font-medium text-foreground transition-colors hover:bg-muted/80"
								>
									Open in Editor
								</button>
								<button
									type="button"
									className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
									aria-label="Delete project"
								>
									<Trash className="size-3.5" />
								</button>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	);
}
