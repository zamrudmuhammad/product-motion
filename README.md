![product-motion editor preview](docs/assets/product-motion-preview.webp)

# product-motion

A web studio for creating short product videos from motion templates.
Pick a template, add your products, arrange the layout, and export.

## Features

- Template gallery with motion presets
- Product list with image, name, and price
- Timeline with per-item timing
- Motion panel for item and card transitions
- Live preview in 9:16 and other aspect ratios

## Tech stack

- TanStack Start and React 19
- Vite 8
- Tailwind CSS v4 and shadcn/ui
- Cloudflare Workers

## Requirements

- Node.js (LTS)
- pnpm 11

## Getting started

```bash
pnpm install
pnpm dev
```

The dev server runs at http://localhost:3000.

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the dev server for all workspaces |
| `pnpm build` | Build all workspaces |
| `pnpm lint` | Run lint across the monorepo |

## Environment variables

Copy `apps/web/.env.example` to `apps/web/.env` and fill in the values.
Server-only secrets must not use the `VITE_` prefix.

## Project structure

```
apps/web              Web application (TanStack Start)
packages/ui           Shared UI components (shadcn/ui)
packages/auth-client  Auth client helpers
```

## License

MIT. See [LICENSE](LICENSE).
