export interface PexelsPhotoSrc {
	original: string;
	large2x: string;
	large: string;
	medium: string;
	small: string;
	tiny: string;
}

export interface PexelsPhoto {
	id: number;
	width: number;
	height: number;
	url: string;
	photographer: string;
	photographer_url: string;
	photographer_id: number;
	avg_color: string;
	src: PexelsPhotoSrc;
	alt: string;
}

export interface PexelsSearchResponse {
	total_results: number;
	page: number;
	per_page: number;
	photos: PexelsPhoto[];
	next_page?: string;
	prev_page?: string;
}

export interface PexelsSearchInput {
	query?: string;
	page?: number;
	per_page?: number;
}
