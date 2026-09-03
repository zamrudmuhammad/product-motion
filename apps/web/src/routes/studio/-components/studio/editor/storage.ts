const STORAGE_VERSION = 1;

type Stored<T> = { version: number; data: T };

export function serialize<T>(data: T): string {
	return JSON.stringify({ version: STORAGE_VERSION, data });
}

export function parseStored<T>(raw: string | null): {
	data?: T;
	error?: string;
} {
	if (!raw) return {};
	try {
		const parsed = JSON.parse(raw) as Stored<T>;
		if (parsed.version !== STORAGE_VERSION) {
			return { error: `Storage version mismatch: ${parsed.version}` };
		}
		return { data: parsed.data };
	} catch {
		return { error: "Corrupt storage" };
	}
}
