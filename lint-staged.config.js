const path = require("node:path");

module.exports = {
	"apps/web/src/**/*.{ts,tsx,js,jsx,css}": (files) => {
		const base = path.join(process.cwd(), "apps/web");
		const relative = files.map((file) => path.relative(base, file));
		return `pnpm --filter web exec biome check --write ${relative.join(" ")}`;
	},
};
