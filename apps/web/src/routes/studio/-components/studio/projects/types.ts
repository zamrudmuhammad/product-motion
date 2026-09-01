export interface ProjectFolder {
	id: string;
	name: string;
	color?: string;
}

export interface ProjectItem {
	id: string;
	title: string;
	folderId?: string;
	lastModified: string;
	template: string;
	duration: string;
	aspectRatio: string;
	starred?: boolean;
}
