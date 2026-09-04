import { useCallback, useEffect, useRef, useState } from "react";
import { searchPexelsPhotos } from "../api/pexels";
import type { PexelsPhoto } from "../types";

const DEBOUNCE_MS = 400;

interface UsePexelsSearchOptions {
	perPage?: number;
}

export function usePexelsSearch({ perPage = 21 }: UsePexelsSearchOptions = {}) {
	const [query, setQuery] = useState("");
	const [photos, setPhotos] = useState<PexelsPhoto[]>([]);
	const [hasMore, setHasMore] = useState(true);
	const [isLoading, setIsLoading] = useState(false);
	const [isLoadingMore, setIsLoadingMore] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const requestIdRef = useRef(0);
	const pageRef = useRef(1);
	const queryRef = useRef("");
	const didInitRef = useRef(false);

	const fetchPage = useCallback(
		async (nextQuery: string, nextPage: number, append: boolean) => {
			const requestId = ++requestIdRef.current;
			if (append) {
				setIsLoadingMore(true);
			} else {
				setIsLoading(true);
				setError(null);
			}
			try {
				const res = await searchPexelsPhotos({
					data: { query: nextQuery, page: nextPage, per_page: perPage },
				});
				if (requestIdRef.current === requestId) {
					if (append) {
						setPhotos((prev) => {
							const seen = new Set(prev.map((p) => p.id));
							return [...prev, ...res.photos.filter((p) => !seen.has(p.id))];
						});
					} else {
						setPhotos(res.photos);
					}
					pageRef.current = nextPage;
					setHasMore(res.next_page != null && res.photos.length > 0);
				}
			} catch (e) {
				if (requestIdRef.current === requestId) {
					if (!append) setPhotos([]);
					setHasMore(false);
					setError(e instanceof Error ? e.message : "Gagal memuat foto");
				}
			}
			if (requestIdRef.current === requestId) {
				setIsLoading(false);
				setIsLoadingMore(false);
			}
		},
		[perPage],
	);

	useEffect(() => {
		const t = setTimeout(() => {
			const trimmed = query.trim();
			if (trimmed === queryRef.current) return;
			queryRef.current = trimmed;
			void fetchPage(trimmed, 1, false);
		}, DEBOUNCE_MS);
		return () => clearTimeout(t);
	}, [query, fetchPage]);

	useEffect(() => {
		if (didInitRef.current) return;
		didInitRef.current = true;
		queryRef.current = "";
		void fetchPage("", 1, false);
	}, [fetchPage]);

	const loadMore = useCallback(() => {
		if (isLoading || isLoadingMore || !hasMore) return;
		void fetchPage(queryRef.current, pageRef.current + 1, true);
	}, [fetchPage, hasMore, isLoading, isLoadingMore]);

	const retry = useCallback(() => {
		void fetchPage(queryRef.current, 1, false);
	}, [fetchPage]);

	return {
		query,
		setQuery,
		photos,
		hasMore,
		isLoading,
		isLoadingMore,
		error,
		loadMore,
		retry,
	};
}
