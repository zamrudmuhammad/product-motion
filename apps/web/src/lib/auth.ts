import { verifySession } from "@product-show/auth-client";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { getAuthApi } from "./auth.server";

export const getSession = createServerFn({ method: "GET" }).handler(
	async () => {
		const sessionId = getCookie("sessionId");

		if (!sessionId) {
			return null;
		}

		try {
			const result = await verifySession(getAuthApi(), sessionId);

			if (!result.valid) {
				return null;
			}

			return { userId: result.userId };
		} catch {
			return null;
		}
	},
);
