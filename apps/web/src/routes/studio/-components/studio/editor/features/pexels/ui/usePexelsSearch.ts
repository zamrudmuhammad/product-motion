import { useCallback, useRef, useState } from "react";
import { searchPexelsPhotos } from "../api/pexels";
import type { PexelsPhoto, PexelsQueryTemplate } from "../types";

interface UsePexelsSearchOptions {
	perPage?: number;
}

export function usePexelsSearch({ perPage = 21 }: UsePexelsSearchOptions = {}) {
	const [query, setQuery] = useState("");
	const [template, setTemplate] = useState<PexelsQueryTemplate>("Background");
	const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
	const [photos, setPhotos] = useState<PexelsPhoto[]>([]);
	const [hasMore, setHasMore] = useState(true);
	const [isLoading, setIsLoading] = useState(false);
	const [isLoadingMore, setIsLoadingMore] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const requestIdRef = useRef(0);
	const pageRef = useRef(1);
	const composedRef = useRef("");

	const fetchPage = useCallback(
		async (composed: string, nextPage: number, append: boolean) => {
			const requestId = ++requestIdRef.current;
			if (append) {
				setIsLoadingMore(true);
			} else {
				setIsLoading(true);
				setError(null);
			}
			try {
				const res = await searchPexelsPhotos({
					data: { query: composed, page: nextPage, per_page: perPage },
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

	const submit = useCallback(() => {
		const composed = `${template} ${query.trim()}`.trim();
		composedRef.current = composed;
		setSubmittedQuery(composed);
		void fetchPage(composed, 1, false);
	}, [template, query, fetchPage]);

	const loadMore = useCallback(() => {
		if (isLoading || isLoadingMore || !hasMore) return;
		void fetchPage(composedRef.current, pageRef.current + 1, true);
	}, [fetchPage, hasMore, isLoading, isLoadingMore]);

	const retry = useCallback(() => {
		void fetchPage(composedRef.current, 1, false);
	}, [fetchPage]);

	return {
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
	};
}
