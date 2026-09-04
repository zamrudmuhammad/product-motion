import { useCallback, useEffect, useRef, useState } from "react";
import type { PersistedBgImage, PexelsPhoto } from "../types";

const BG_IMAGE_STORAGE_KEY = "studio.backgroundImage";
const BG_IMAGE_STORAGE_KEY_V1 = "studio.backgroundImage:v1";

function isPersistedBgImage(value: unknown): value is PersistedBgImage {
	if (typeof value !== "object" || value === null) return false;
	const v = value as Record<string, unknown>;
	return (
		(v.kind === "upload" || v.kind === "pexels") && typeof v.url === "string"
	);
}

function readStored(): PersistedBgImage | null {
	try {
		const v1 = localStorage.getItem(BG_IMAGE_STORAGE_KEY_V1);
		if (v1) {
			const parsed: unknown = JSON.parse(v1);
			if (isPersistedBgImage(parsed)) {
				localStorage.removeItem(BG_IMAGE_STORAGE_KEY);
				return parsed;
			}
		}
		const legacy = localStorage.getItem(BG_IMAGE_STORAGE_KEY);
		if (legacy) return { kind: "upload", url: legacy };
	} catch {
		// ignore storage read errors
	}
	return null;
}

interface UseBackgroundImageOptions {
	onImageChange?: (url: string) => void;
}

export function useBackgroundImage({
	onImageChange,
}: UseBackgroundImageOptions = {}) {
	const [active, setActive] = useState<PersistedBgImage | null>(null);
	const hasPersistedRef = useRef(false);
	const didRestoreRef = useRef(false);
	const onImageChangeRef = useRef(onImageChange);

	useEffect(() => {
		onImageChangeRef.current = onImageChange;
	});

	useEffect(() => {
		if (didRestoreRef.current) return;
		didRestoreRef.current = true;
		const stored = readStored();
		if (stored) {
			setActive(stored);
			hasPersistedRef.current = true;
			try {
				localStorage.setItem(BG_IMAGE_STORAGE_KEY_V1, JSON.stringify(stored));
				localStorage.removeItem(BG_IMAGE_STORAGE_KEY);
			} catch {
				// ignore quota/storage errors
			}
			onImageChangeRef.current?.(stored.url);
		}
	}, []);

	useEffect(() => {
		if (!hasPersistedRef.current) {
			hasPersistedRef.current = true;
			return;
		}
		try {
			if (active) {
				localStorage.setItem(BG_IMAGE_STORAGE_KEY_V1, JSON.stringify(active));
			} else {
				localStorage.removeItem(BG_IMAGE_STORAGE_KEY_V1);
			}
		} catch {
			// ignore quota/storage errors
		}
	}, [active]);

	const selectUpload = useCallback((file: File | undefined) => {
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (event) => {
			const url = event.target?.result as string;
			setActive({ kind: "upload", url });
			onImageChangeRef.current?.(url);
		};
		reader.readAsDataURL(file);
	}, []);

	const selectPexels = useCallback((photo: PexelsPhoto) => {
		const next: PersistedBgImage = {
			kind: "pexels",
			url: photo.src.large2x,
			photo: {
				id: photo.id,
				photographer: photo.photographer,
				photographer_url: photo.photographer_url,
				pageUrl: photo.url,
				alt: photo.alt,
			},
		};
		setActive(next);
		onImageChangeRef.current?.(next.url);
	}, []);

	return {
		active,
		activeUrl: active?.url ?? null,
		activePhotoId: active?.kind === "pexels" ? active.photo.id : null,
		selectUpload,
		selectPexels,
	};
}
