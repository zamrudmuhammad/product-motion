<!-- intent-skills:start -->
# TanStack Intent - before editing files, run the matching guidance command.
tanstackIntent:
  - id: "@tanstack/devtools#devtools-app-setup"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools#devtools-app-setup"
    for: "Install TanStack Devtools, pick framework adapter (React/Vue/Solid/Preact), register plugins via plugins prop, configure shell (position, hotkeys, theme, hideUntilHover, requireUrlFlag, eventBusConfig). TanStackDevtools component, defaultOpen, localStorage persistence."
  - id: "@tanstack/devtools#devtools-marketplace"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools#devtools-marketplace"
    for: "Publish plugin to npm and submit to TanStack Devtools Marketplace. PluginMetadata registry format, plugin-registry.ts, pluginImport (importName, type), requires (packageName, minVersion), framework tagging, multi-framework submissions, featured plugins."
  - id: "@tanstack/devtools#devtools-plugin-panel"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools#devtools-plugin-panel"
    for: "Build devtools panel components that display emitted event data. Listen via EventClient.on(), handle theme (light/dark), use @tanstack/devtools-ui components. Plugin registration (name, render, id, defaultOpen), lifecycle (mount, activate, destroy), max 3 active plugins. Two paths: Solid.js core with devtools-ui for multi-framework support, or framework-specific panels."
  - id: "@tanstack/devtools#devtools-production"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools#devtools-production"
    for: "Handle devtools in production vs development. removeDevtoolsOnBuild, devDependency vs regular dependency, conditional imports, NoOp plugin variants for tree-shaking, non-Vite production exclusion patterns."
  - id: "@tanstack/devtools-event-client#devtools-bidirectional"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools-event-client#devtools-bidirectional"
    for: "Two-way event patterns between devtools panel and application. App-to-devtools observation, devtools-to-app commands, time-travel debugging with snapshots and revert. structuredClone for snapshot safety, distinct event suffixes for observation vs commands, serializable payloads only."
  - id: "@tanstack/devtools-event-client#devtools-event-client"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools-event-client#devtools-event-client"
    for: "Create typed EventClient for a library. Define event maps with typed payloads, pluginId auto-prepend namespacing, emit()/on()/onAll()/onAllPluginEvents() API. Connection lifecycle (5 retries, 300ms), event queuing, enabled/disabled state, SSR fallbacks, singleton pattern. Unique pluginId requirement to avoid event collisions."
  - id: "@tanstack/devtools-event-client#devtools-instrumentation"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools-event-client#devtools-instrumentation"
    for: "Analyze library codebase for critical architecture and debugging points, add strategic event emissions. Identify middleware boundaries, state transitions, lifecycle hooks. Consolidate events (1 not 15), debounce high-frequency updates, DRY shared payload fields, guard emit() for production. Transparent server/client event bridging."
  - id: "@tanstack/devtools-vite#devtools-vite-plugin"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/devtools-vite#devtools-vite-plugin"
    for: "Configure @tanstack/devtools-vite for source inspection (data-tsd-source, inspectHotkey, ignore patterns), console piping (client-to-server, server-to-client, levels), enhanced logging, server event bus (port, host, HTTPS), production stripping (removeDevtoolsOnBuild), editor integration (launch-editor, custom editor.open). Must be FIRST plugin in Vite config. Vite ^6 || ^7 only."
  - id: "@tanstack/react-start#lifecycle/migrate-from-nextjs"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/react-start#lifecycle/migrate-from-nextjs"
    for: "Step-by-step migration from Next.js App Router to TanStack Start: route definition conversion, API mapping, server function conversion from Server Actions, middleware conversion, data fetching pattern changes."
  - id: "@tanstack/react-start#react-start"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/react-start#react-start"
    for: "React bindings for TanStack Start: createStart, StartClient, StartServer, React-specific imports, re-exports from @tanstack/react-router, full project setup with React, useServerFn hook."
  - id: "@tanstack/react-start#react-start/server-components"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/react-start#react-start/server-components"
    for: "Implement, review, debug, and refactor TanStack Start React Server Components in React 19 apps. Use when tasks mention @tanstack/react-start/rsc, renderServerComponent, createCompositeComponent, CompositeComponent, renderToReadableStream, createFromReadableStream, createFromFetch, Composite Components, React Flight streams, loader or query owned RSC caching, router.invalidate, structuralSharing: false, selective SSR, stale names like renderRsc or .validator, or migration from Next App Router RSC patterns. Do not use for generic SSR or non-TanStack RSC frameworks except brief comparison."
  - id: "@tanstack/router-core#router-core"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core"
    for: "Framework-agnostic core concepts for TanStack Router: route trees, createRouter, createRoute, createRootRoute, createRootRouteWithContext, addChildren, Register type declaration, route matching, route sorting, file naming conventions. Entry point for all router skills."
  - id: "@tanstack/router-core#router-core/auth-and-guards"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/auth-and-guards"
    for: "Route protection with beforeLoad, redirect()/throw redirect(), isRedirect helper, authenticated layout routes (_authenticated), non-redirect auth (inline login), RBAC with roles and permissions, auth provider integration (Auth0, Clerk, Supabase), router context for auth state."
  - id: "@tanstack/router-core#router-core/code-splitting"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/code-splitting"
    for: "Automatic code splitting (autoCodeSplitting), .lazy.tsx convention, createLazyFileRoute, createLazyRoute, lazyRouteComponent, getRouteApi for typed hooks in split files, codeSplitGroupings per-route override, splitBehavior programmatic config, critical vs non-critical properties."
  - id: "@tanstack/router-core#router-core/data-loading"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/data-loading"
    for: "Route loader option, loaderDeps for cache keys, staleTime/gcTime/ defaultPreloadStaleTime SWR caching, pendingComponent/pendingMs/ pendingMinMs, errorComponent/onError/onCatch, beforeLoad, router context and createRootRouteWithContext DI pattern, router.invalidate, Await component, deferred data loading with unawaited promises."
  - id: "@tanstack/router-core#router-core/navigation"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/navigation"
    for: "Link component, useNavigate, Navigate component, router.navigate, ToOptions/NavigateOptions/LinkOptions, from/to relative navigation, activeOptions/activeProps, preloading (intent/viewport/render), preloadDelay, navigation blocking (useBlocker, Block), createLink, linkOptions helper, scroll restoration, MatchRoute."
  - id: "@tanstack/router-core#router-core/not-found-and-errors"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/not-found-and-errors"
    for: "notFound() function, notFoundComponent, defaultNotFoundComponent, notFoundMode (fuzzy/root), errorComponent, CatchBoundary, CatchNotFound, isNotFound, NotFoundRoute (deprecated), route masking (mask option, createRouteMask, unmaskOnReload)."
  - id: "@tanstack/router-core#router-core/path-params"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/path-params"
    for: "Dynamic path segments ($paramName), splat routes ($ / _splat), optional params ({-$paramName}), prefix/suffix patterns ({$param}.ext), useParams, params.parse/stringify, pathParamsAllowedCharacters, i18n locale patterns."
  - id: "@tanstack/router-core#router-core/search-params"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/search-params"
    for: "validateSearch, search param validation with Zod/Valibot/ArkType adapters, fallback(), search middlewares (retainSearchParams, stripSearchParams), custom serialization (parseSearch, stringifySearch), search param inheritance, loaderDeps for cache keys, reading and writing search params."
  - id: "@tanstack/router-core#router-core/ssr"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/ssr"
    for: "Non-streaming and streaming SSR, RouterClient/RouterServer, renderRouterToString/renderRouterToStream, createRequestHandler, defaultRenderHandler/defaultStreamHandler, HeadContent/Scripts components, head route option (meta/links/styles/scripts), ScriptOnce, automatic loader dehydration/hydration, memory history on server, data serialization, document head management."
  - id: "@tanstack/router-core#router-core/type-safety"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-core#router-core/type-safety"
    for: "Full type inference philosophy (never cast, never annotate inferred values), Register module declaration, from narrowing on hooks and Link, strict:false for shared components, getRouteApi for code-split typed access, addChildren with object syntax for TS perf, LinkProps and ValidateLinkOptions type utilities, as const satisfies pattern."
  - id: "@tanstack/router-plugin#router-plugin"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/router-plugin#router-plugin"
    for: "TanStack Router bundler plugin for route generation and automatic code splitting. Supports Vite, Webpack, Rspack, and esbuild. Configures autoCodeSplitting, routesDirectory, target framework, and code split groupings."
  - id: "@tanstack/start-client-core#start-core"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-client-core#start-core"
    for: "Core overview for TanStack Start: tanstackStart() Vite plugin, getRouter() factory, root route document shell (HeadContent, Scripts, Outlet), client/server entry points, routeTree.gen.ts, tsconfig configuration. Entry point for all Start skills."
  - id: "@tanstack/start-client-core#start-core/auth-server-primitives"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-client-core#start-core/auth-server-primitives"
    for: "Server-side authentication primitives for TanStack Start: session cookies (HttpOnly, Secure, SameSite, __Host- prefix), session read/issue/destroy via createServerFn and middleware, OAuth authorization-code flow with state and PKCE, password-reset enumeration defense, CSRF for non-GET RPCs, rate limiting auth endpoints, session rotation on privilege change. Pairs with router-core/auth-and-guards for the routing side."
  - id: "@tanstack/start-client-core#start-core/deployment"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-client-core#start-core/deployment"
    for: "Deploy to Cloudflare Workers, Netlify, Vercel, Node.js/Docker, Bun, Railway. Selective SSR (ssr option per route), SPA mode, static prerendering, ISR with Cache-Control headers, SEO and head management."
  - id: "@tanstack/start-client-core#start-core/execution-model"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-client-core#start-core/execution-model"
    for: "Isomorphic-by-default principle, environment boundary functions (createServerFn, createServerOnlyFn, createClientOnlyFn, createIsomorphicFn), ClientOnly component, useHydrated hook, import protection, dead code elimination, environment variable safety (VITE_ prefix, process.env)."
  - id: "@tanstack/start-client-core#start-core/middleware"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-client-core#start-core/middleware"
    for: "createMiddleware, request middleware (.server only), server function middleware (.client + .server), context passing via next({ context }), sendContext for client-server transfer, global middleware via createStart in src/start.ts, middleware factories, method order enforcement, fetch override precedence."
  - id: "@tanstack/start-client-core#start-core/server-functions"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-client-core#start-core/server-functions"
    for: "createServerFn (GET/POST), validator (Zod or function), useServerFn hook, server context utilities (getRequest, getRequestHeader, setResponseHeader, setResponseStatus), error handling (throw errors, redirect, notFound), streaming, FormData handling, file organization (.functions.ts, .server.ts)."
  - id: "@tanstack/start-client-core#start-core/server-routes"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-client-core#start-core/server-routes"
    for: "Server-side API endpoints using the server property on createFileRoute, HTTP method handlers (GET, POST, PUT, DELETE), createHandlers for per-handler middleware, handler context (request, params, context), request body parsing, response helpers, file naming for API routes."
  - id: "@tanstack/start-server-core#start-server-core"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/start-server-core#start-server-core"
    for: "Server-side runtime for TanStack Start: createStartHandler, request/response utilities (getRequest, setResponseHeader, setCookie, getCookie, useSession), three-phase request handling, AsyncLocalStorage context."
  - id: "@tanstack/virtual-file-routes#virtual-file-routes"
    run: "pnpm dlx @tanstack/intent@latest load @tanstack/virtual-file-routes#virtual-file-routes"
    for: "Programmatic route tree building as an alternative to filesystem conventions: rootRoute, index, route, layout, physical, defineVirtualSubtreeConfig. Use with TanStack Router plugin's virtualRouteConfig option."
<!-- intent-skills:end -->

# Project shadcn/ui preset

This project uses the shadcn/ui preset generated by the following command:

```bash
pnpm dlx shadcn@latest init --preset bqoK --base radix --template start --monorepo --pointer
```

Key conventions all agents must follow when adding or editing UI components:

- **Style preset**: `radix-nova`.
- **Base primitive library**: `radix-ui` (import `Slot` and primitives from `radix-ui`, not `@radix-ui/*`).
- **Icon library**: `@phosphor-icons/react`.
- **Sans font**: `DM Sans Variable` (imported via `@fontsource-variable/dm-sans`).
- **Component package**: `packages/ui` (`@product-show/ui`) with the following exports:
  - `@product-show/ui/components/<Component>` for shared UI components.
  - `@product-show/ui/lib/utils` for `cn()`.
  - `@product-show/ui/globals.css` for the design-system CSS.
- **Component location inside `packages/ui`**: `packages/ui/src/components/<Component>.tsx` (no `ui/` subfolder).
- **Global CSS source of truth**: `packages/ui/src/styles/globals.css`.
- **App entry CSS**: `apps/web/src/styles.css` imports `@product-show/ui/globals.css` and declares `@source` for `apps/web` and `packages`.
- **components.json**: both `packages/ui/components.json` and `apps/web/components.json` are configured for the `radix-nova` preset.
- **Button component** must use the existing `radix-nova` implementation (`data-slot`, `data-variant`, `data-size`, `rounded-lg`, `h-8`, etc.).
- **Cursor**: buttons and `[role="button"]` use `cursor: pointer` (`--pointer` flag).
- When adding new shadcn components, prefer `pnpm dlx shadcn@latest add <component>` from within the appropriate workspace and verify that the output matches the `radix-nova` style. If the CLI is unavailable, manually copy the `radix-nova` version from the shadcn registry.
- When `packages/ui` adds a dependency that is used inside shared components (e.g. `radix-ui`), also add it to `apps/web/package.json` so Vite can resolve it from the app root. Always rerun `pnpm install` and restart `pnpm dev`.

# React correctness & structure rules

These apply everywhere in `apps/web`, not just the `studio/` editor. They are enforced by the pre-commit hook (see bottom) — fix the reported issue rather than bypassing the hook.

## Must follow — these are correctness bugs, not style

1. **No side effects during render.** Never assign to a ref's `.current`, call a state setter unconditionally, or mutate shared state in the render body — only inside event handlers, `useEffect`, or `useLayoutEffect`.
2. **Guard browser-only globals.** Any use of `window`, `document`, `localStorage`, or `navigator` outside an event handler must be guarded (`typeof window !== "undefined"`) or done inside `useEffect`. This app is SSR'd via TanStack Start — an unguarded global crashes the server render, it does not just warn.
3. **Version anything persisted to `localStorage`.** Key format `"<name>:v<N>"`. Bump `N` and handle/discard old shapes whenever the persisted data shape changes, so old saved data is ignored instead of crashing the app.
4. **Notify a parent from the event that caused the change, not from an effect watching derived state.** Call the parent callback directly inside the handler that changes the value. Don't add a `useEffect` that fires a callback whenever some derived value changes — that adds extra render passes and is easy to accidentally loop.

## Should follow — structure & quality

5. **Split a component along concerns, not at a line-count trigger.** When a file mixes (a) state/coordination, (b) multiple visually distinct sections, and (c) reusable pure logic: keep coordination in the parent; move each visually distinct section into a sibling component inside a same-purpose subfolder (e.g. a `timeline/` folder next to `TimelinePanel.tsx`); move non-UI state logic into a `use<Name>.ts` hook in that folder; move pure helpers/constants/types into `*-helpers.ts` / `*-constants.ts` / `types.ts`. **Stop and reconsider instead of forcing it** if the extraction needs more than ~12 props to wire the child back to the parent — that's a sign to lift shared state into a hook/context instead, not to split harder.
5a. **The 12-props stop condition only applies to component/hook splits, not pure-logic extraction.** A hook that keeps growing (drag/gesture orchestration, layout math, etc.) is often one concern with several *internal* sub-computations: hit-testing, geometry, decision heuristics. If a chunk of that logic takes plain values in and returns plain values out — no `useRef`/`useState`/DOM access of its own — extract it to a pure function in a sibling `*-helpers.ts` (or a small folder of them, e.g. `<hook-name>/geometry.ts`, `placement.ts`) regardless of prop count, since there's no child component being wired up. Keep in the hook only what genuinely needs the hook's refs/state/DOM. This keeps orchestration-heavy hooks (e.g. `useCanvasLayoutDrag`) from growing past ~300-400 lines of mixed concerns before anyone notices.
6. **One export shape per file: components only.** A file exporting a React component should not also export constants, pure functions, or types — move those to a sibling non-component file and import them. Mixed exports break Fast Refresh (forces a full reload instead of a hot-swap).
7. **Every interactive control needs a programmatic name and keyboard support.** Icon-only buttons/inputs get `aria-label`; every `<label>` uses `htmlFor` matching the control's `id`; any `onClick` on a non-interactive element (`div`/`span`) also gets `role="button" tabIndex={0}` plus an `onKeyDown` for Enter/Space, or becomes a real `<button type="button">`.

## Enforced automatically

- **`.husky/pre-commit`** — fast, offline checks on every commit: `lint-staged` (Biome format + lint on staged `apps/web/src` files), then `tsc --noEmit` for `apps/web` if any `apps/web` file is staged.
- **`.husky/pre-push`** — slower, network-dependent check before code leaves your machine: `react-doctor --scope changed` for `apps/web`, only when `apps/web/src` changed since the last push.

A failing hook means one of the rules above was violated — fix it, don't skip the hook (`--no-verify`).

# Project docs, roadmap & plan tracking

The repo root `docs/` folder (NOT under `apps/web/`) holds product roadmap
and planning docs — check it before starting non-trivial work, and use it
to write things down rather than losing them in chat:

- `docs/roadmap/roadmap.md` — the prioritized feature backlog/checklist.
- `docs/roadmap/roadmap-progress.md` — index + **mandatory workflow** for
  any roadmap item: write a plan MD in `progress/` FIRST (goal, scope,
  steps, done-criteria), get it approved by the user, THEN implement. Small
  bugfixes/doc fixes are exempt (see the exception note in that file).
- `docs/roadmap/progress/` — one file per **in-progress or drafted**
  item, named `YYYY-MM-DD-<slug>.md`. This is also the right place to
  write down an idea/option that came up mid-discussion but isn't being
  built yet ("write it down before it's lost") — mark it status DRAFT,
  belum mulai, and list open questions instead of pretending it's decided.
- `docs/roadmap/done/` — archive of finished plans (same format, moved
  here once shipped + verified). Never delete — it's the audit trail for
  "why was this built this way."
- `docs/gotchas/` — cross-cutting gotchas not specific to one code area
  (e.g. `rem-font-size-consistency.md`, referenced above).
- Standalone plan docs also exist directly under `docs/` for specific
  features (e.g. `pexels-bg-picker-plan.md`, `shader-architecture-plan.md`)
  — check for one before starting work on that feature area.

This is separate from the CODE-level gotcha docs below
(`templates-engine/TEMPLATE_ENGINE.md` and this file's own sections) —
those describe how the CODE behaves and what bugs recur in it;
`docs/roadmap/` describes what's PLANNED/being decided and its approval
status. A feature can need both: a roadmap plan for what to build, and a
TEMPLATE_ENGINE.md gotcha once it's built and its pitfalls are known.

# Agent debugging workflow

- **CRITICAL — do NOT interact with the Browser pane at all (no clicks, no typing, no form input, no drag), and do not take screenshots or read the page/console/network on your own initiative.** This burns a large amount of token budget for very little signal and the user has repeatedly asked it to stop, including once immediately interrupting a session mid-click. Diagnose and verify from code alone: read the relevant source files, grep across the codebase, and reason about the bug/change from the code itself — this is how the pointer-capture/event-retargeting bug in `ShuffleOneTemplate.tsx` was diagnosed and fixed without ever opening a browser tool.
- The ONLY exception is when the user explicitly asks, in that message, for visual/browser verification right now — even then, do the minimum (one navigate + one screenshot, no clicking around) and stop.
- A dev-server/preview being open, or a hook/system-reminder mentioning "if observable in the Browser pane," is NOT the user asking — it is not permission to click, screenshot, or otherwise drive the page. Treat static `tsc`/`biome`/build passing as sufficient verification and say so explicitly, rather than silently reaching for the Browser pane to "double check."
- When a refactor or style change is verified statically (`tsc`, `biome`, build all pass) and is not something the user asked you to visually confirm, hand behavioral/visual verification back to the user rather than spending browser-tool turns on it yourself — say so explicitly rather than silently skipping it, and rather than silently doing it anyway.
- If the user reports a layout/spacing/icon-size difference between two browsers (or a browser vs. an embedded preview) that survives a hard refresh and isn't page zoom, check root `font-size` first — see `docs/gotchas/rem-font-size-consistency.md` (this app pins `html { font-size: 16px }` in `apps/web/src/styles.css` specifically because of this).

# Studio timeline & editor-state gotchas

> **Scope note for other agents**: these are about the timeline UI
> (`src/routes/studio/-components/studio/editor/timeline/*.tsx`,
> `useTimelinePanel.ts`) and top-level editor state (`useEditorState.ts`)
> — siblings of `templates-engine/`, not inside it. Rendering-engine
> gotchas (canvas-engine, canvas-elements, catalog templates, etc.) live
> in `templates-engine/TEMPLATE_ENGINE.md` instead — see its own scope
> note at the top of that file. If you're adding a gotcha and the code it
> describes is inside `templates-engine/`, it belongs there, not here.

1. **A `pointer-events-none` overlay wrapper silently kills every child
   that doesn't re-enable it — including drag.** Floating/overlay layers
   (timeline floating product track, playhead line) are `pointer-events-none`
   so seek/scrub passes through — but any new interactive child rendered
   inside such a wrapper is dead on arrival: no click, no drag, no error,
   and the code looks perfectly correct on read. Real bug: the
   `TimelineProductList` reorder strip rendered inside the floating track
   overlay and "couldn't be dragged at all" — the fix was one class
   (`pointer-events-auto` on the list root). Whenever you add an
   interactive element inside an overlay, assert its pointer-events chain
   back to the root; a dead control inside a `pointer-events-none`
   ancestor is a review red flag.
2. **Reorder-slot math must run against the order WITHOUT the dragged
   item (insert-before semantics) — never index into the full order while
   skipping it.** Finding "the first card whose midpoint is past the
   pointer" in the full list and skipping the dragged entry shifts every
   index after the dragged slot by one: a pointer left of the dragged slot
   resolves to the card AFTER it, so the item moves the WRONG way, the
   next event flips it back, and the list oscillates every frame (reads as
   violent shaking, not as a logic bug). Real bug: timeline product
   reorder shook until the computation was rewritten as filter-out-then-
   insert (`without = order minus dragged` → `insertAt` → compare-or-commit).
   Hysteresis, animation-canceling, and width-locking are legitimate guards
   on top — but they treat symptoms; if a reorder shakes, re-derive the
   slot math first.
3. **Template switching needs PER-TEMPLATE memory for BOTH placement AND
   look, not a blind reset to defaults — a reset-only fix creates its own
   regression, and a placement-only memory creates a subtler one.**
   `handleSelectTemplate` originally left `layoutConfig` completely
   untouched across a switch, so a built-in item's zone (`slots`/`nodes`)
   silently carried over from whichever template was active before, even
   into a template whose zone set wasn't designed for that placement (e.g.
   a template that puts `product_info` in `header` inheriting a
   `product_card` placement from the previous template). The FIRST fix
   (force-reset every switch to the new template's `registry.ts`
   `defaultSlots`) solved that but broke something else: switching
   A → B → A wiped out whatever the user had just arranged on A, because
   nothing remembered it — every return to a template looked "hancur
   berantakan" to the user even though they'd customized it seconds
   earlier. The SECOND fix (session-only per-template memory, but scoped
   to placement only — `nodes`/`slots`/`layoutOrder`/`cardTopCount` —
   deliberately excluding `copyStyles`/`cardPreset`/`zoneSpacing` on the
   assumption those are look/style choices a user expects to persist
   across templates) fixed that but had its OWN gap: those excluded
   fields lived directly on the single shared `layoutConfig` with no
   per-template memory at all, so editing a badge's Position/Align on
   template B and then switching to A or C — visited before or not —
   showed B's style bleeding through (real user report, confirmed by
   testing: "kok di template lain gak ingat placement-nya sendiri, malah
   ikut punya template lain?"). **Correct fix**: `useEditorState.ts` keeps
   a session-only `snapshotByTemplate: Record<templateId,
   TemplateSnapshot>` map, where `TemplateSnapshot` now covers BOTH
   placement (`nodes`/`slots`/`layoutOrder`/`cardTopCount`) AND look
   (`copyStyles`/`cardPreset`/`zoneSpacing`/`zoneScale`/`clipartBadge`/
   `brandMarkMode`) — deliberately still excluding project-level CONTENT
   that should keep surviving a template switch: `customTitleText`/
   `customBrandText`/`ctaText`/`currency`/`productInfoHidden`/
   `cardTransition`/`brandLogoImage`/`cardRadius`. On every switch,
   `handleSelectTemplate`: (1) snapshots the OUTGOING template's current
   `TemplateSnapshot` into the map via `extractTemplateSnapshot`, (2)
   restores the INCOMING template's remembered snapshot if it has one
   (visited before this session), (3) only falls back to `registry.ts`
   `defaultSlots` + `defaultLook` — starting from THAT template's OWN
   defaults, never from the outgoing template's current `layoutConfig` —
   the FIRST time a template is ever visited. **Any new template MUST add
   a matching `defaultSlots` AND `defaultLook` entry in `registry.ts`**
   (used for that first-visit case; `defaultLook`'s doc comment on
   `TemplateMetadata` lists exactly which fields), with EVERY tracked
   look field present even if `undefined` — a field silently omitted from
   `defaultLook` would leak the outgoing template's value through the
   `{...prev, ...defaultLook}` spread instead of clearing it, since a
   key with an `undefined` value still overwrites on spread but a MISSING
   key does not. `activeTemplateId`/`snapshotByTemplate` ARE persisted to
   `localStorage` (`STORAGE_KEY_ACTIVE_TEMPLATE`/
   `STORAGE_KEY_SNAPSHOT_BY_TEMPLATE` in `useEditorState.ts`) — a page
   reload restores whichever template was active and every visited
   template's own remembered state, per explicit user decision (the
   original "session-only, v1 scope cut" behavior was reversed; only an
   explicit Timeline reset action clears a template's CURRENT state, never
   a page reload).
   **`defaultSlots` only covers built-in items (`BuiltinLayoutId`)** —
   a custom text/image node (UUID id, added via "+ Add item") has no
   registry entry to fall back to, so on a template's first-ever visit
   it gets marked `LayoutNode.unplaced` instead (`markCustomNodesUnplaced`,
   called right after `applyTemplateDefaultSlots` in `handleSelectTemplate`).
   An unplaced node keeps its last `zone` but is filtered out of canvas
   rendering (`visibleZoneItems`) and its old zone's Layers/Timeline list,
   and surfaces in the Layers panel's "Belum ditempatkan" section (and a
   matching card on the canvas preview itself, `UnplacedItemsOverlay.tsx`)
   via the shared `UnplacedItemRow.tsx` (editor root) — a tap-anywhere row
   (Radix `DropdownMenu`, no separate button-per-action) offering the three
   resolutions: assign a zone (`placeUnplacedItem`), hide it in its last
   zone instead (`hideUnplacedItem`, reuses the existing `hidden` toggle),
   or delete it (`removeLayoutNode`). Both surfaces MUST keep using this
   shared row, not their own copy — that's what guarantees they never drift
   out of sync on which actions are offered. `canvas-preview/
   useUnplacedItemsTray.ts` owns the open/closed state so it can be shared
   across two DOM locations: the full card floats over the canvas
   (`UnplacedItemsOverlay`, top-anchored) and its collapsed form
   (`UnplacedItemsBadge`, icon-only) sits next to `PreviewToolbar` at the
   bottom instead of overlapping the artwork — closing the card via its (X)
   only flips to the collapsed badge, it does NOT resolve anything; the item
   stays `unplaced` until one of the three actions above runs. Returning to
   an already-visited template skips this whole flow —
   its remembered `TemplatePlacementSnapshot` already has a real zone for
   every node.
4. **The Timeline reset menu ("Reset style" / "Reset Teks ke Default" /
   "Reset semua item") never touches canvas background/shader, or
   `brandMarkMode`/`brandLogoImage`.** `defaultLayoutPlacement` (item
   placement/structure), `defaultStyleConfig` (visual style knobs), and
   `defaultTextContent` (built-in headline/brand/CTA text) in
   `templates-engine/layout/layout-items.ts` are explicit whitelists of
   `TemplateElementLayout` fields — see the doc comment on that interface
   before adding a new field. Two things are deliberately excluded from
   ALL THREE reset actions: `backgroundStyle`/`baseBackground`/
   `backgroundShader` (owned in `useEditorState`, per an explicit user
   decision — the user resets background themselves via the Style tab);
   and `brandMarkMode`/`brandLogoImage` — a content-mode switch and an
   uploaded asset, neither a style knob nor plain text. Real regression
   this guards against: `defaultStyleConfig` originally reset
   `brandMarkMode` to `"text"`, which visually hid a user-uploaded logo
   even though `brandLogoImage` itself was left alone (user report: "reset
   style menghapus logo yang diupload"). Do not "complete" the reset menu
   by wiring background or `brandMarkMode`/`brandLogoImage` in — both were
   deliberately carved out.

# Studio templates engine

Before adding, moving, or restructuring anything under
`src/routes/studio/-components/studio/editor/templates-engine/`, read
`templates-engine/TEMPLATE_ENGINE.md` first (folder architecture,
registration recipe, scaling triggers, visual/responsive rules).
When editing a specific template, also read
`templates-engine/template-plans/<template-id>.md`.

---

# Penemuan Penting Dalam Iterasi

Agent: tambahkan entry baru ke sini SETIAP KALI kamu menemukan & memperbaiki
bug/gotcha non-trivial (bukan typo/style kecil) DAN user sudah eksplisit
mengonfirmasi perbaikannya bekerja — bukan asumsi sepihak tanpa konfirmasi.
Satu bullet = satu paragraf ringkas (root cause + fix-nya), tanpa sub-bullet,
ditambahkan di
akhir list ini — jangan menulis ulang/reorganisasi entry lama.

* Grid 4-kolom di canvas utama adalah snap HELPER, bukan pembatas — jangan clamp index kolom ke `[0, cols]` dan jangan snap kalau posisi belum dekat ke garis (`SNAP_THRESHOLD_PCT` di `geometry.ts`); tanpa threshold ini grid terasa seperti magnet yang menarik dari jarak jauh.

* `GridSnapGuide` menghighlight cell berdasarkan garis di sisi KIRI cell itu. Untuk resize tepi kanan, tepi item nempel ke garis yang justru sisi KANAN cell sebelumnya — kalau index garis dipakai apa adanya untuk highlight, cell yang menyala selalu satu cell kegeseran dari tempat tepi item benar-benar mendarat (kurangi 1 khusus untuk edge kanan).

* Gesture "scale" (content-scale item free maupun `cardScale` Card Pack) jangan dihitung dari jarak Euclidean ke titik tengah — jarak selalu positif, jadi begitu pointer melewati titik tengah, jaraknya mengecil dulu lalu membesar lagi di sisi lain dan terasa seperti resize "kebalik arah". Solusi yang benar-benar simpel dan sesuai ekspektasi user: hitung dari DELTA HORIZONTAL murni sejak drag mulai (kanan = besar, kiri = kecil), bukan dari titik tumpu atau proyeksi diagonal manapun.

* Card Pack resize BUKAN box-resize (mengubah `cardRect.widthPct`) — itu terasa seperti mengubah kotak seleksi, bukan card-nya. Resize Card Pack sekarang murni scale konten (`cardScale`, `transform: scale()` di wrapper INNER, bukan di box luar yang pegang posisi/hit-area) — pola ini aman karena tidak butuh mengukur ulang ukuran asli konten (akar masalah yang bikin 3× regresi di percobaan-percobaan sebelumnya).

* Karena Card Pack di-scale tanpa mengubah box luarnya, outline seleksi biru jadi tidak pernah representasikan ukuran visual sebenarnya begitu di-scale — daripada terasa "meleset"/buggy, outline itu dihapus total untuk Card Pack (resize icon saja sudah cukup jadi penanda).

* Saat drag item/Card dimulai, jangan pernah paksa TITIK TENGAH item pindah ke posisi pointer (`freeRectFromPointer` lama melakukan ini) — kalau user mulai grab dari tepi/sudut (bukan tengah persis), item akan "melompat" saat drag pertama kali digerakkan. Simpan grab-offset (jarak pointer ke pojok kiri-atas item, dalam persen kanvas) di pointer-down, lalu selama drag hitung posisi dari `pointer - offset`, bukan dari titik tengah.

* `ShuffleOneCardPack`'s stage punya `max-w-[270px]` internal — kalau `cardRect.widthPct` (box luar Card Pack) di-resize lebih lebar dari 270px, konten stage mentok di 270px tapi nempel rata KIRI (block-level tanpa `mx-auto`), sedangkan outline/box luar tetap selebar aslinya — muncul gap kosong di sisi kanan. Tambahkan `mx-auto` di elemen stage supaya konten center kalau box luarnya lebih lebar dari cap internal.

* Setiap kali menambah field baru ke `TemplateElementLayout` yang sifatnya placement/structure (seperti `cardScale`), field itu harus di-wire ke DUA whitelist terpisah, bukan cuma tipe-nya saja: `useEditorState.ts`'s `TemplateSnapshot`/`extractTemplateSnapshot` (biar ikut tersimpan per-template saat ganti-template) DAN `layout-items.ts`'s `defaultLayoutPlacement` (biar ikut ke-reset oleh tombol "Reset Semua Elemen Item"). Lupa salah satu berarti field itu "nyangkut" (tidak ikut reset atau hilang saat ganti-template balik).

* `defaultNodes()` di `layout-items.ts` tidak pernah kasih `rect` ke title/logo, jadi keduanya jatuh ke fallback yang SAMA PERSIS (`CardPackChrome`'s `DEFAULT_FREE_RECT`) — setelah Reset atau di dokumen baru, badge brand selalu numpuk pas di atas headline karena dua item beda itu kebetulan mendarat di koordinat yang sama. Fix: beri default `rect` per-zone (`defaultFreeRectFor`), bukan satu fallback generik untuk semua free item.

* Jangan asumsikan sebuah gap/box-terlalu-besar itu soal grid/snap — `FilmstripCardPack` overflow ke kanan karena kartunya masih pakai LEBAR FIXED DALAM PX (`cardWidthFor`, dihitung dari asumsi canvas 720px), sisa arsitektur dari SEBELUM sistem `cardRect` free-position ada, sudah tidak nyambung dengan lebar box asli (`cardRect.widthPct`). Kalau sebuah template terasa "beda sendiri" dari 3 template lain yang seragam, curigai dulu apakah dia masih pakai pola lama yang belum dimigrasikan.

* `DEFAULT_CARD_RECT`/`DEFAULT_CARD_WIDTH_PCT`: jangan hardcode `xPct` terpisah dari `widthPct` untuk memposisikan sesuatu di tengah (`xPct: 15, widthPct: 70` itu SECARA KEBETULAN center karena `15+70/2=50`) — turunkan `xPct` dari `widthPct` (`(100-widthPct)/2`) supaya tetap center-by-construction walau `widthPct` diubah nanti, bukan "kebetulan" yang gampang lupa disinkronkan.

* Kalau elemen kelihatan "ketutup"/hilang di belakang elemen lain, JANGAN langsung asumsikan itu bug z-index — cek dulu pakai `elementFromPoint` di devtools (klik di titik yang katanya "ketutup", lihat elemen apa yang kena). Kasus resize icon Card Pack yang kelihatan "kepotong card": z-index-nya sebenarnya SUDAH benar (icon selalu topmost di setiap titik, terbukti lewat `elementFromPoint`) — itu cuma separuh badannya sengaja overlap ke background putih card (`-bottom-2` vs tinggi icon 20px), bikin ilusi visual "kepotong" padahal render-nya utuh. Fix aslinya cuma geser offset (`-bottom-6`) supaya tidak overlap sama sekali, bukan naikkan z-index (yang tidak akan mengubah apa-apa karena bukan itu masalahnya).

* `brandMarkMode` (toggle teks vs logo-gambar) JANGAN pernah ikut jadi bagian per-template snapshot/`defaultLook` — dia harus jadi PROJECT-LEVEL persis seperti `brandLogoImage` (sudah ada precedent regresi yang sama persis untuk tombol Reset, lihat gotcha #4 di atas). Kalau `brandMarkMode` ikut disimpan per-template, ganti ke template yang belum pernah dibuka di sesi ini akan jatuh ke default template itu (`"text"`), menimpa mode "Logo" yang user pilih — logo gambar kelihatan "hilang/berubah" padahal `brandLogoImage`-nya sendiri tidak pernah kesentuh. Pola umum: kalau sebuah field adalah TOGGLE MODE konten (bukan structural placement atau visual style knob murni), taruh dia di project-level, bukan per-template.

* Mental model pasca migrasi free-position (jangan salah paham lagi ke depannya): dulu tiap "template" punya struktur canvas-nya SENDIRI-SENDIRI (zona header/product_card/footer kaku) — praktis 4 canvas berbeda. Sekarang cuma ada SATU canvas utama yang sama (`CardPackChrome` — surface free-position, title/logo, grid snap 4-kolom, semuanya seragam) dipakai bareng oleh keempatnya. Yang membedakan satu "template" dari yang lain sekarang murni Card Pack (produk) yang di-plug-in sebagai `children` ke canvas yang sama itu — Shuffle Pack (tumpukan animasi shuffle), Arc Pack (fan melengkung), Filmstrip Pack (foto geser + rail thumbnail), Promo Marquee Pack (belt foto looping). Card Pack sendiri adalah SATU OBJEK ADDON free-position (`cardRect`/`cardScale`/`cardHidden` di `TemplateElementLayout`), bisa digeser/resize/scale bebas di canvas itu sama seperti title/logo — bukan lagi bagian struktural kaku milik template seperti dulu.

* Penamaan di kode sempat KETINGGALAN dari pergeseran arsitektur di atas — 4 file catalog masih bernama `XxxTemplate.tsx` dan scaffold bersama masih `TemplateCardChrome.tsx`, padahal keduanya sekarang lebih akurat disebut "Card Pack" (bukan lagi "Template" yang berarti canvas utuh berdiri sendiri). Sudah di-rename (naming-only, tanpa perubahan perilaku): `ShuffleOneTemplate`→`ShuffleOneCardPack`, `ArcCarouselTemplate`→`ArcCarouselCardPack`, `FilmstripTemplate`→`FilmstripCardPack`, `PromoMarqueeTemplate`→`PromoMarqueeCardPack`, `TemplateCardChrome`→`CardPackChrome`. Sengaja TIDAK ikut di-rename: `TemplateGrid`/`LeftPanel`/`TemplateCategory`/`TEMPLATE_REGISTRY`/`TemplateRenderer`/seluruh `useEditorState.ts` (ini genuinely soal "user memilih template", istilahnya sudah benar), dan `TemplateElementLayout`/`TemplateProps`/`TemplateMetadata` (data model bersama, dipakai 53+ file, rename-nya diff mekanis murni tanpa manfaat kejelasan yang sepadan biaya reviewnya). Kalau nemu import/referensi lama (`XxxTemplate`/`TemplateCardChrome`) di kode baru, itu bug — bukan gaya penamaan yang sah dipertahankan.

* Beda "Template" vs "Card Pack" (WAJIB paham sebelum sentuh `templates-engine/` atau `useEditorState.ts`, biar tidak salah nebak lagi seperti sesi ini): **Template = satu paket LENGKAP** yang dipilih user dari galeri kiri (`TemplateGrid`) — nama entry di `TEMPLATE_REGISTRY` (mis. "Shuffle One"), isinya DUA hal sekaligus: (1) **Card Pack** — cara produk ditampilkan/beranimasi di dalam Card (shuffle stack/arc fan/filmstrip slide/marquee belt), file-nya `catalog/**/*CardPack.tsx`; DAN (2) default lain yang SAMA SEKALI BUKAN bagian Card Pack — teks default (`customTitleText`/`customBrandText`), preset visual card (`cardPreset`), dll, yang didefinisikan di `registry.ts`'s `defaultLook`/`defaultSlots`. Analogi: Template itu paket combo di menu, Card Pack itu lauk utamanya — combo-nya bawa nasi+minum (default teks/style) juga, yang bukan bagian dari lauk. Makanya `activeTemplateId`/`snapshotByTemplate`/`handleSelectTemplate`/`TemplateGrid` TETAP pakai kata "Template" (mereka ngurus paket LENGKAP, level di atas Card Pack) — bukan lupa di-rename, itu keputusan sengaja. Singkatnya: **Card Pack ⊂ Template** (Card Pack adalah salah satu bagian/isi dari Template, bukan sinonim/pengganti kata Template).
