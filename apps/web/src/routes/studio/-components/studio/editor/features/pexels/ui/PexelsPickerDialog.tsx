import { ArrowClockwise, MagnifyingGlass } from "@phosphor-icons/react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@product-show/ui/components/dialog";
import type { PexelsPhoto } from "../types";
import { usePexelsSearch } from "./usePexelsSearch";

const SKELETON_KEYS = [
	"pexels-skeleton-1",
	"pexels-skeleton-2",
	"pexels-skeleton-3",
	"pexels-skeleton-4",
	"pexels-skeleton-5",
	"pexels-skeleton-6",
];

interface PexelsPickerDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSelect: (photo: PexelsPhoto) => void;
}

export function PexelsPickerDialog({
	open,
	onOpenChange,
	onSelect,
}: PexelsPickerDialogProps) {
	const {
		query,
		setQuery,
		photos,
		hasMore,
		isLoading,
		isLoadingMore,
		error,
		loadMore,
		retry,
	} = usePexelsSearch();

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Browse Pexels</DialogTitle>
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

				<label htmlFor="pexels-search" className="sr-only">
					Cari foto
				</label>
				<div className="relative">
					<MagnifyingGlass className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
					<input
						id="pexels-search"
						type="text"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder="Cari: sneaker, studio, gradient..."
						spellCheck={false}
						className="h-8 w-full rounded-lg border border-border bg-white pl-8 pr-3 text-[11px] outline-none placeholder:text-muted-foreground/50 focus:border-foreground focus:ring-1 focus:ring-foreground"
					/>
				</div>

				{error ? (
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
								{photos.map((photo) => (
									<button
										key={photo.id}
										type="button"
										onClick={() => {
											onSelect(photo);
											onOpenChange(false);
										}}
										aria-label={`Pilih foto oleh ${photo.photographer}`}
										className="group relative aspect-[3/4] overflow-hidden rounded-lg border border-border bg-muted transition-transform hover:scale-[1.02]"
									>
										<img
											src={photo.src.medium}
											alt={photo.alt || `Foto oleh ${photo.photographer}`}
											loading="lazy"
											className="size-full object-cover"
										/>
										<span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[9px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
											{photo.photographer}
										</span>
									</button>
								))}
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
