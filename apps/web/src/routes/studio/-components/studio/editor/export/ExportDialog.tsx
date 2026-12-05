import { Button } from "@product-show/ui/components/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@product-show/ui/components/dialog";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
	EXPORT_STAGE_ATTR,
	type ExportFps,
	type ExportHeight,
	exportStageToMp4,
} from "./export-video";

type ExportStatus = "idle" | "rendering" | "done" | "error";

interface ExportDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	durationSec: number;
	currentTimeSec: number;
	onSeek: (timeSec: number) => void;
	onPause: () => void;
}

const HEIGHT_OPTIONS: { value: ExportHeight; label: string }[] = [
	{ value: 720, label: "720p" },
	{ value: 1080, label: "1080p" },
];

const FPS_OPTIONS: { value: ExportFps; label: string }[] = [
	{ value: 30, label: "30 fps" },
	{ value: 60, label: "60 fps" },
];

function nextPaint(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
	});
}

export function ExportDialog({
	open,
	onOpenChange,
	durationSec,
	currentTimeSec,
	onSeek,
	onPause,
}: ExportDialogProps) {
	const [targetHeight, setTargetHeight] = useState<ExportHeight>(720);
	const [fps, setFps] = useState<ExportFps>(30);
	const [status, setStatus] = useState<ExportStatus>("idle");
	const [progress, setProgress] = useState({ done: 0, total: 0 });
	const [errorMessage, setErrorMessage] = useState("");
	const abortRef = useRef<AbortController | null>(null);

	const seek = async (timeSec: number) => {
		flushSync(() => onSeek(timeSec));
		await nextPaint();
	};

	const handleStart = async () => {
		const stage = document.querySelector<HTMLElement>(`[${EXPORT_STAGE_ATTR}]`);
		if (!stage) {
			setStatus("error");
			setErrorMessage("Preview tidak ditemukan.");
			return;
		}

		onPause();
		const restoreTimeSec = currentTimeSec;
		const controller = new AbortController();
		abortRef.current = controller;
		setStatus("rendering");
		setErrorMessage("");
		setProgress({ done: 0, total: 0 });

		try {
			const blob = await exportStageToMp4({
				stage,
				targetHeight,
				fps,
				durationSec,
				seek,
				signal: controller.signal,
				onProgress: (done, total) => setProgress({ done, total }),
			});
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = `product-motion-${targetHeight}p-${fps}fps.mp4`;
			link.click();
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
			setStatus("done");
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") {
				setStatus("idle");
			} else {
				setStatus("error");
				setErrorMessage(
					error instanceof Error ? error.message : "Export gagal.",
				);
			}
		} finally {
			abortRef.current = null;
			await seek(restoreTimeSec);
		}
	};

	const isRendering = status === "rendering";
	const percent =
		progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (isRendering) return;
				onOpenChange(next);
			}}
		>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Export video</DialogTitle>
					<DialogDescription>
						MP4 H.264. Durasi mengikuti timeline ({durationSec.toFixed(1)} s).
					</DialogDescription>
				</DialogHeader>

				<div className="flex flex-col gap-4 text-sm">
					<fieldset className="flex flex-col gap-2" disabled={isRendering}>
						<legend className="mb-1 text-xs font-medium text-muted-foreground">
							Resolution (short side)
						</legend>
						<div className="flex gap-2">
							{HEIGHT_OPTIONS.map((option) => (
								<Button
									key={option.value}
									type="button"
									variant={
										targetHeight === option.value ? "default" : "outline"
									}
									aria-pressed={targetHeight === option.value}
									onClick={() => setTargetHeight(option.value)}
								>
									{option.label}
								</Button>
							))}
						</div>
					</fieldset>

					<fieldset className="flex flex-col gap-2" disabled={isRendering}>
						<legend className="mb-1 text-xs font-medium text-muted-foreground">
							Frame rate
						</legend>
						<div className="flex gap-2">
							{FPS_OPTIONS.map((option) => (
								<Button
									key={option.value}
									type="button"
									variant={fps === option.value ? "default" : "outline"}
									aria-pressed={fps === option.value}
									onClick={() => setFps(option.value)}
								>
									{option.label}
								</Button>
							))}
						</div>
					</fieldset>

					{status === "rendering" && (
						<div className="flex flex-col gap-1">
							<div className="h-2 w-full overflow-hidden rounded-full bg-muted">
								<div
									className="h-full bg-primary transition-[width] duration-150"
									style={{ width: `${percent}%` }}
								/>
							</div>
							<span className="text-xs text-muted-foreground">
								Rendering {progress.done}/{progress.total} frame ({percent}%)
							</span>
						</div>
					)}

					{status === "done" && (
						<p className="text-xs text-muted-foreground">
							Video sudah diunduh.
						</p>
					)}

					{status === "error" && (
						<p className="text-xs text-destructive">{errorMessage}</p>
					)}
				</div>

				<div className="flex justify-end gap-2 pt-2">
					<Button
						type="button"
						variant="outline"
						disabled={isRendering}
						onClick={() => onOpenChange(false)}
					>
						Close
					</Button>
					{isRendering ? (
						<Button
							type="button"
							variant="destructive"
							onClick={() => abortRef.current?.abort()}
						>
							Cancel
						</Button>
					) : (
						<Button type="button" onClick={handleStart}>
							Export
						</Button>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
