# Template Defaults Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Organize template defaults by template folder so content, layout, style, and motion defaults scale to hundreds of templates without duplicating configuration.

**Architecture:** Each template owns a `defaults.ts` module exporting a typed defaults object. The central registry imports lightweight manifests/defaults and remains the single lookup point for lazy components and metadata. Existing layout/content resolver behavior remains backward-compatible while renderer files consume their colocated defaults.

**Tech Stack:** TypeScript, React, TanStack/Vite, Node built-in test runner, Biome.

**Spec:** `docs/roadmap/roadmap.md` and the template-default discussion in the active task.

## Global Constraints

- Preserve existing template behavior and localStorage compatibility.
- Keep template placeholders separate from project-global user content.
- User-authored copy must continue to propagate across templates.
- Do not remove the existing zone compatibility layer in this refactor.
- Every change must pass the focused Node tests, `pnpm --filter web run typecheck`, and Biome.

---

### Task 1: Establish colocated defaults modules

**Files:**
- Create: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/catalog/ecommerce/shuffle-one/defaults.ts`
- Create: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/catalog/ecommerce/promo-marquee/defaults.ts`
- Create: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/catalog/cards/arc-carousel/defaults.ts`
- Create: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/catalog/cards/filmstrip/defaults.ts`
- Modify: existing template renderer files to import colocated defaults.

**Interfaces:**
- Each module exports `templateDefaults` containing `content`, `look`, and `slots`.
- Renderers consume their own defaults without changing their public `TemplateProps` API.

- [x] **Step 1: Write failing tests**

Add a test asserting every registered template exposes a title placeholder through its defaults manifest.

- [x] **Step 2: Run the focused test and verify it fails**

Run `node --experimental-strip-types --test src/routes/studio/-components/studio/editor/templates-engine/content/template-defaults.test.ts`.

Expected: FAIL because colocated defaults/manifests do not exist yet.

- [x] **Step 3: Implement colocated defaults**

Move the current template-specific values into the four `defaults.ts` files, preserving exact values:

```ts
content: { title: "New\nArrival" }
content: { title: "BEST\nSELLER" }
content: { title: "SALE" }
content: { title: "50%\nOFF" }
```

- [x] **Step 4: Run focused tests, typecheck, and Biome**

Run the focused Node test, `pnpm --filter web run typecheck`, and Biome on changed files.

- [ ] **Step 5: Commit**

Commit with `refactor: colocate template defaults`.

### Task 2: Make registry consume colocated defaults

**Files:**
- Modify: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/registry.ts`
- Modify: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/types.ts`
- Modify: template renderer imports as needed.

**Interfaces:**
- `TemplateMetadata.defaultContent` is sourced from the colocated defaults module.
- `TemplateMetadata.defaultLook` and `defaultSlots` remain compatible during migration.

- [x] **Step 1: Add/extend failing registry test**

Assert that registry metadata for all four templates matches the colocated defaults object.

- [x] **Step 2: Run the test and verify failure**

Run the focused test and confirm registry values are not yet linked to colocated defaults.

- [x] **Step 3: Implement registry wiring**

Import defaults modules into the registry and assign `defaultContent`, `defaultLook`, and `defaultSlots` from them without importing renderer components eagerly.

- [x] **Step 4: Verify**

Run tests, typecheck, and Biome.

- [ ] **Step 5: Commit**

Commit with `refactor: source registry defaults from template modules`.

### Task 3: Remove duplicated renderer defaults and document extension points

**Files:**
- Modify: four template renderer files.
- Modify: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/TEMPLATE_ENGINE.md`.
- Modify: `apps/web/src/routes/studio/-components/studio/editor/templates-engine/content/template-content.ts` if needed.

**Interfaces:**
- Renderers use colocated defaults for fallback values.
- Future templates add a folder with `defaults.ts`, `manifest.ts`/registry entry, and renderer without editing unrelated templates.

- [x] **Step 1: Add regression test for user-authored content**

Verify `origin: "user"` still wins over any template default and that placeholder content remains template-local.

- [x] **Step 2: Run tests and verify current behavior**

Run the focused Node tests before renderer cleanup.

- [x] **Step 3: Remove duplicated constants**

Delete duplicated title/slot/look defaults from renderer files only after imports are wired; keep renderer-specific geometry constants in the renderer.

- [x] **Step 4: Update template engine documentation**

Document the folder contract and the `defaultContent`/`contentOrigins` rules for future agents.

- [x] **Step 5: Verify all checks**

Run focused tests, full web typecheck, and Biome.

- [ ] **Step 6: Commit**

Commit with `docs: document scalable template defaults`.
