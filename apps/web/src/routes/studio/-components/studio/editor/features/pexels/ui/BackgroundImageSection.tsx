import { useRef, useState } from "react";
import { PexelsLogo } from "./PexelsLogo";
import { PexelsPickerDialog } from "./PexelsPickerDialog";
import { useBackgroundImage } from "./useBackgroundImage";

interface BackgroundImageSectionProps {
	onImageChange?: (url: string) => void;
}

export function BackgroundImageSection({
	onImageChange,
}: BackgroundImageSectionProps) {
	const { active, activeUrl, selectUpload, selectPexels } = useBackgroundImage({
		onImageChange,
	});
	const [pickerOpen, setPickerOpen] = useState(false);
	const imageInputRef = useRef<HTMLInputElement>(null);

	return (
		<div className="space-y-2">
			<input
				ref={imageInputRef}
				type="file"
				accept="image/*"
				className="hidden"
				aria-label="Upload gambar background"
				onChange={(e) => {
					selectUpload(e.target.files?.[0]);
					e.target.value = "";
				}}
			/>
			{activeUrl ? (
				<button
					type="button"
					onClick={() => imageInputRef.current?.click()}
					className="h-16 w-full overflow-hidden rounded-lg border border-border bg-cover bg-center"
					style={{ backgroundImage: `url(${activeUrl})` }}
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
			{active?.kind === "pexels" && (
				<p className="text-[10px] text-muted-foreground">
					Photo by{" "}
					<a
						href={active.photo.photographer_url}
						target="_blank"
						rel="noreferrer"
						className="underline underline-offset-2"
					>
						{active.photo.photographer}
					</a>{" "}
					on{" "}
					<a
						href={active.photo.pageUrl}
						target="_blank"
						rel="noreferrer"
						className="underline underline-offset-2"
					>
						Pexels
					</a>
				</p>
			)}
			<button
				type="button"
				onClick={() => setPickerOpen(true)}
				className="flex h-8 w-full items-center justify-between rounded-lg border border-border bg-white px-2.5 text-[11px] font-medium hover:bg-muted/40"
			>
				<span>Browse Background</span>
				<PexelsLogo className="h-3.5 w-auto shrink-0" />
			</button>
			{pickerOpen && (
				<PexelsPickerDialog
					open={pickerOpen}
					onOpenChange={setPickerOpen}
					onSelect={selectPexels}
					activePexels={active?.kind === "pexels" ? active : null}
				/>
			)}
		</div>
	);
}
