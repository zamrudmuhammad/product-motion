# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TanStack Start, React 19, Vite 8, Tailwind CSS v4, shadcn/ui (bqoK / radix-nova preset), Cloudflare Workers, pnpm workspace, Turborepo.

## Users

Product marketers, creators, and solo founders who need to turn product assets into short, motion-rich showcase videos without deep animation expertise.

## Product Purpose

A web-based product-show studio (comparable to similar product-video tools for product videos) that lets users pick motion templates, drop in product media, and generate shareable product videos.

## Positioning

Template-first product videos: users start from curated motion templates and customize content, rather than building animations from scratch.

## Durable constraints

- Monorepo with one TanStack Start app (`apps/web`) and shared UI package (`packages/ui`).
- TanStack Router file-based routing with route-level code splitting.
- Cloudflare Worker deployment with `auth-api` (D1-backed) via service binding.
- shadcn/ui preset `bqoK` (`radix-nova` style) is the source of truth for UI components.
- Route domains: `/` (home), `/studio` (editor), `/account`, `/blog`.

## Open decisions

- Final brand name (currently using "Product Show" as a placeholder).
- Exact motion template library, export formats, and editor feature set.
