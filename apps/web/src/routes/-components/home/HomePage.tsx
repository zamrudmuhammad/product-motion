import { Button } from "@product-show/ui/components/button";
import { getRouteApi, Link } from "@tanstack/react-router";

const routeApi = getRouteApi("/");

export function HomePage() {
	const session = routeApi.useLoaderData();

	return (
		<div className="p-8">
			<h1 className="text-4xl font-bold">Welcome to Product Show</h1>
			<p className="mt-4 text-lg">
				Edit <code>src/routes/index.tsx</code> to get started.
			</p>
			{session ? (
				<p className="mt-4 text-sm text-muted-foreground">
					Signed in as user {session.userId}
				</p>
			) : (
				<p className="mt-4 text-sm text-muted-foreground">Not signed in</p>
			)}
			<Button asChild className="mt-6">
				<Link to="/studio">Buka Studio</Link>
			</Button>
		</div>
	);
}
