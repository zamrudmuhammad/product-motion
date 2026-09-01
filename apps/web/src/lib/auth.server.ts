import { env } from "cloudflare:workers";

export function getAuthApi() {
	return env.AUTH_API;
}
