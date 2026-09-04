import { lazy, Suspense, useEffect, useState } from "react";

const Agentation = lazy(() =>
	import("agentation").then((m) => ({ default: m.Agentation })),
);

export function DevAgentation() {
	const [ready, setReady] = useState(false);

	useEffect(() => {
		setReady(true);
	}, []);

	if (!ready || process.env.NODE_ENV !== "development") return null;

	return (
		<Suspense fallback={null}>
			<Agentation
				endpoint="http://localhost:4747"
				onSessionCreated={(sessionId) => {
					console.log("Agentation session:", sessionId);
				}}
			/>
		</Suspense>
	);
}
