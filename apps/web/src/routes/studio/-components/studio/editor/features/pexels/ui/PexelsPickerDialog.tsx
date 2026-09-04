import { ArrowClockwise, MagnifyingGlass } from "@phosphor-icons/react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@product-show/ui/components/dialog";
import type { PexelsPhoto, PexelsPhotoMeta } from "../types";
import { PEXELS_QUERY_TEMPLATES } from "../types";
import { usePexelsSearch } from "./usePexelsSearch";

interface PexelsPickerDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSelect: (photo: PexelsPhoto) => void;
	activePexels?: { url: string; photo: PexelsPhotoMeta } | null;
}

export function PexelsPickerDialog({
	open,
	onOpenChange,
	onSelect,
	activePexels = null,
}: PexelsPickerDialogProps) {
	const {
		query,
		setQuery,
		template,
		setTemplate,
		submittedQuery,
		photos,
		hasMore,
		isLoading,
		isLoadingMore,
		error,
		submit,
		loadMore,
		retry,
	} = usePexelsSearch();
	const activePhotoId = activePexels?.photo.id ?? null;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Browse Background</DialogTitle>
					<DialogDescription>
						Photos provided by{" "}
						<a
							href="https://www.pexels.com"
							target="_blank"
							rel="noreferrer"
							className="underline underline-offset-2"
						>
							Pexels
						</a>
						. Klik foto untuk dipakai sebagai background.
					</DialogDescription>
				</DialogHeader>

				{activePexels && (
					<div className="flex items-center gap-2.5 rounded-lg border border-border bg-muted/40 p-2">
						<img
							src={activePexels.url}
							alt={
								activePexels.photo.alt ||
								`Foto oleh ${activePexels.photo.photographer}`
							}
							className="h-14 w-10 shrink-0 rounded-md border border-border object-cover"
						/>
						<div className="min-w-0">
							<p className="text-[11px] font-semibold">Background aktif</p>
							<p className="truncate text-[10px] text-muted-foreground">
								Photo by{" "}
								<a
									href={activePexels.photo.photographer_url}
									target="_blank"
									rel="noreferrer"
									className="underline underline-offset-2"
								>
									{activePexels.photo.photographer}
								</a>{" "}
								on{" "}
								<a
									href={activePexels.photo.pageUrl}
									target="_blank"
									rel="noreferrer"
									className="underline underline-offset-2"
								>
									Pexels
								</a>
							</p>
						</div>
					</div>
				)}

				<form
					className="flex gap-1.5"
					onSubmit={(e) => {
						e.preventDefault();
						submit();
					}}
				>
					<label htmlFor="pexels-template" className="sr-only">
						Template keyword
					</label>
					<select
						id="pexels-template"
						value={template}
						onChange={(e) =>
							setTemplate(
								e.target.value as (typeof PEXELS_QUERY_TEMPLATES)[number],
							)
						}
						className="h-8 w-[110px] shrink-0 rounded-lg border border-border bg-white px-1.5 text-[11px] font-medium outline-none focus:border-foreground"
					>
						{PEXELS_QUERY_TEMPLATES.map((t) => (
							<option key={t} value={t}>
								{t}
							</option>
						))}
					</select>
					<label htmlFor="pexels-search" className="sr-only">
						Cari foto
					</label>
					<div className="relative flex-1">
						<MagnifyingGlass className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
						<input
							id="pexels-search"
							type="text"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder="Kata kunci, mis: sneaker orange..."
							spellCheck={false}
							className="h-8 w-full rounded-lg border border-border bg-white pl-8 pr-3 text-[11px] outline-none placeholder:text-muted-foreground/50 focus:border-foreground focus:ring-1 focus:ring-foreground"
						/>
					</div>
					<button
						type="submit"
						aria-label="Cari foto"
						className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-white hover:bg-muted/40"
					>
						<MagnifyingGlass className="size-4" />
					</button>
				</form>

				{submittedQuery && (
					<p className="-mt-2 text-[10px] text-muted-foreground">
						Mencari: &ldquo;{submittedQuery}&rdquo;
					</p>
				)}

				{!submittedQuery && !isLoading ? (
					<p className="rounded-lg border border-dashed border-border p-6 text-center text-[11px] text-muted-foreground">
						Pilih template, ketik kata kunci, lalu tekan Enter atau tombol cari.
					</p>
				) : error ? (
					<div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-6 text-center">
						<p className="text-[11px] text-muted-foreground">{error}</p>
						<button
							type="button"
							onClick={retry}
							className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border bg-white px-2.5 text-[11px] font-medium hover:bg-muted/40"
						>
							<ArrowClockwise className="size-3.5" />
							Coba lagi
						</button>
					</div>
				) : (
					<div className="max-h-72 overflow-y-auto">
						{isLoading && photos.length === 0 ? (
							<output
								aria-label="Memuat foto"
								className="grid grid-cols-3 gap-1.5"
							>
								{SKELETON_KEYS.map((key) => (
									<div
										key={key}
										className="aspect-[3/4] animate-pulse rounded-lg bg-muted"
									/>
								))}
							</output>
						) : photos.length === 0 ? (
							<p className="rounded-lg border border-dashed border-border p-6 text-center text-[11px] text-muted-foreground">
								Tidak ada foto untuk pencarian ini.
							</p>
						) : (
							<div className="grid grid-cols-3 gap-1.5">
								{photos.map((photo) => {
									const isActive = photo.id === activePhotoId;
									return (
										<button
											key={photo.id}
											type="button"
											onClick={() => {
												onSelect(photo);
												onOpenChange(false);
											}}
											aria-label={`Pilih foto oleh ${photo.photographer}`}
											className={`group relative aspect-[3/4] overflow-hidden rounded-lg border bg-muted transition-transform hover:scale-[1.02] ${
												isActive
													? "border-foreground ring-2 ring-foreground"
													: "border-border"
											}`}
										>
											<img
												src={photo.src.medium}
												alt={photo.alt || `Foto oleh ${photo.photographer}`}
												loading="lazy"
												className="size-full object-cover"
											/>
											{isActive && (
												<span className="absolute left-1 top-1 rounded-md bg-foreground px-1.5 py-0.5 text-[9px] font-semibold text-background">
													Aktif
												</span>
											)}
											<span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[9px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
												{photo.photographer}
											</span>
										</button>
									);
								})}
							</div>
						)}

						{hasMore && photos.length > 0 && (
							<button
								type="button"
								onClick={loadMore}
								disabled={isLoadingMore}
								className="mt-2 h-8 w-full rounded-lg border border-border bg-white text-[11px] font-medium hover:bg-muted/40 disabled:opacity-50"
							>
								{isLoadingMore ? "Memuat..." : "Load more"}
							</button>
						)}
					</div>
				)}

				<p className="text-[10px] text-muted-foreground">
					Photo by Pexels contributors — kredit fotografer tercantum di tiap
					foto.
				</p>
			</DialogContent>
		</Dialog>
	);
}

const SKELETON_KEYS = [
	"pexels-skeleton-1",
	"pexels-skeleton-2",
	"pexels-skeleton-3",
	"pexels-skeleton-4",
	"pexels-skeleton-5",
	"pexels-skeleton-6",
];
