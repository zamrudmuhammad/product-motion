import { env } from "cloudflare:workers";

export function getPexelsApiKey(): string | undefined {
	return env.PEXELS_API_KEY;
}
