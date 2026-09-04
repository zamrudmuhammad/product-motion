import { useEffect, useRef, useState } from "react";
import type { PexelsPhoto } from "../types";
import { PexelsPickerDialog } from "./PexelsPickerDialog";

const BG_IMAGE_STORAGE_KEY = "studio.backgroundImage";

interface BackgroundImageSectionProps {
	onImageChange?: (url: string) => void;
}

export function BackgroundImageSection({
	onImageChange,
}: BackgroundImageSectionProps) {
	const [imageUrl, setImageUrl] = useState<string | null>(null);
	const [pickerOpen, setPickerOpen] = useState(false);
	const hasLoadedStoredImage = useRef(false);
	const imageInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (!hasLoadedStoredImage.current) {
			hasLoadedStoredImage.current = true;
			return;
		}
		try {
			if (imageUrl) {
				localStorage.setItem(BG_IMAGE_STORAGE_KEY, imageUrl);
			} else {
				localStorage.removeItem(BG_IMAGE_STORAGE_KEY);
			}
		} catch {
			// ignore quota/storage errors
		}
	}, [imageUrl]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: run once on mount to restore the persisted background image
	useEffect(() => {
		try {
			const stored = localStorage.getItem(BG_IMAGE_STORAGE_KEY);
			if (stored) {
				setImageUrl(stored);
				onImageChange?.(stored);
			}
		} catch {
			// ignore storage read errors
		}
	}, []);

	const handleSelectFile = (file: File | undefined) => {
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (event) => {
			const url = event.target?.result as string;
			setImageUrl(url);
			onImageChange?.(url);
		};
		reader.readAsDataURL(file);
	};

	const handleSelectPexels = (photo: PexelsPhoto) => {
		setImageUrl(photo.src.large2x);
		onImageChange?.(photo.src.large2x);
	};

	return (
		<div className="space-y-2">
			<input
				ref={imageInputRef}
				type="file"
				accept="image/*"
				className="hidden"
				aria-label="Upload gambar background"
				onChange={(e) => {
					handleSelectFile(e.target.files?.[0]);
					e.target.value = "";
				}}
			/>
			{imageUrl ? (
				<button
					type="button"
					onClick={() => imageInputRef.current?.click()}
					className="h-16 w-full overflow-hidden rounded-lg border border-border bg-cover bg-center"
					style={{ backgroundImage: `url(${imageUrl})` }}
					aria-label="Ganti background image"
				/>
			) : (
				<button
					type="button"
					onClick={() => imageInputRef.current?.click()}
					className="flex h-16 w-full items-center justify-center rounded-lg border border-dashed border-border text-[11px] text-muted-foreground hover:bg-muted/40"
				>
					Upload gambar
				</button>
			)}
			<button
				type="button"
				onClick={() => setPickerOpen(true)}
				className="h-8 w-full rounded-lg border border-border bg-white text-[11px] font-medium hover:bg-muted/40"
			>
				Browse Pexels...
			</button>
			{pickerOpen && (
				<PexelsPickerDialog
					open={pickerOpen}
					onOpenChange={setPickerOpen}
					onSelect={handleSelectPexels}
				/>
			)}
		</div>
	);
}
