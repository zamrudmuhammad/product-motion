# 002 — Guard `document.body` reads in client-only render paths

- **Status**: TODO
- **Commit**: 53b4cbd
- **Severity**: HIGH
- **Category**: Bugs & correctness
- **Rule**: react-doctor/no-unguarded-browser-global-in-render-or-hook-init
- **Estimated scope**: 2 files, 2 small edits

## Problem

Both `CopyStylePopover` and the `PopoverPortal` in `item-extra-settings` call `createPortal(..., document.body)` directly in the render path. Under TanStack Start SSR the render path can execute on the server, where `document` is undefined and `createPortal` is unavailable. The rule `react-doctor/no-unguarded-browser-global-in-render-or-hook-init` flags this as an error.

`apps/web/src/routes/studio/-components/studio/editor/copy/CopyStylePopover.tsx:449`

```tsx
  return panel ? content : createPortal(content, document.body)
```

`apps/web/src/routes/studio/-components/studio/editor/copy/item-extra-settings.tsx:250-261`

```tsx
  return createPortal(
    <div
      ref={panelRef}
      ...
    >
      {children}
    </div>,
    document.body,
  )
```

The project already uses the correct pattern in `StudioPage` (lines 89-120): a `host` state is set in `useLayoutEffect` and the component returns `null` until the host is available.

## Target

The canonical fix is: *Move browser-only reads into an effect or event, guard them behind a client-only render path, or use useSyncExternalStore with a stable server snapshot.* For these two portals, follow the existing project convention: initialize a host ref in `useLayoutEffect`, guard the portal with that ref, and return `null` on the first server render.

`CopyStylePopover.tsx` — change the body of `CopyStylePopover` so it uses a host state:

Current target line:
```tsx
  return panel ? content : createPortal(content, document.body)
```

Replace with:
```tsx
  const [host, setHost] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    setHost(document.body)
  }, [])
  if (!host) return null
  return panel ? content : createPortal(content, host)
```

`item-extra-settings.tsx` — change the `PopoverPortal` component so it uses a host state:

Current return:
```tsx
  return createPortal(
    <div
      ref={panelRef}
      className="fixed z-[200] w-[230px] rounded-xl border border-border/60 bg-white p-2.5 shadow-lg select-text"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {children}
    </div>,
    document.body,
  )
```

Replace with:
```tsx
  const [host, setHost] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    setHost(document.body)
  }, [])
  if (!host) return null
  return createPortal(
    <div
      ref={panelRef}
      className="fixed z-[200] w-[230px] rounded-xl border border-border/60 bg-white p-2.5 shadow-lg select-text"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {children}
    </div>,
    host,
  )
```

Add `useState` and `useLayoutEffect` to the React imports in both files if not already present (verify current imports).

## Repo conventions to follow

- Match the existing `StudioHeaderButtons` / `StudioHeaderRight` pattern in `StudioPage.tsx` exactly:
  - `const [host, setHost] = useState<HTMLElement | null>(null)`
  - `useLayoutEffect(() => { setHost(document.body) }, [])`
  - `if (!host) return null` before the `createPortal` call.
- Use `useLayoutEffect` (the project already uses it in `StudioPage`).
- Do not change the popover content, event handlers, or class names.

## Steps

1. Open `apps/web/src/routes/studio/-components/studio/editor/copy/CopyStylePopover.tsx`.
2. At the top of the component function body (after the existing hooks and refs), add `const [host, setHost] = useState<HTMLElement | null>(null)`.
3. Add `useLayoutEffect(() => { setHost(document.body) }, [])`.
4. Replace `return panel ? content : createPortal(content, document.body)` with:
   ```tsx
   if (!host) return null
   return panel ? content : createPortal(content, host)
   ```
5. Ensure the React import includes `useState` and `useLayoutEffect`.
6. Open `apps/web/src/routes/studio/-components/studio/editor/copy/item-extra-settings.tsx`.
7. Find the `PopoverPortal` function.
8. Add `const [host, setHost] = useState<HTMLElement | null>(null)`.
9. Add `useLayoutEffect(() => { setHost(document.body) }, [])`.
10. Add `if (!host) return null` just before the `return createPortal(...)` statement.
11. Replace `document.body` with `host` in the `createPortal` second argument.
12. Ensure the React import includes `useState` and `useLayoutEffect`.
13. Run `npx react-doctor@latest --scope changed`. The `no-unguarded-browser-global-in-render-or-hook-init` diagnostics for these two files must disappear and the score must not regress.
14. Run the repo's lint and typecheck commands.

## Boundaries

- Do NOT change the popover content, styling, or event handling.
- Do NOT replace `createPortal` with non-portal rendering.
- Do NOT remove the `panel` prop behavior in `CopyStylePopover`.
- STOP if `document` is used elsewhere in render in these files and is not guarded.

## Verification

- **Mechanical**: `npx react-doctor@latest --scope changed` clears `react-doctor/no-unguarded-browser-global-in-render-or-hook-init` for `CopyStylePopover.tsx` and `item-extra-settings.tsx`, and the score does not drop.
- **Mechanical**: `pnpm biome check` and `pnpm tsc --noEmit` pass with no new errors.
- **Behavior check**: In `/studio`, open a copy style popover and open an extra settings popover. Both must mount and unmount correctly, and the popover must still appear in the correct position over the canvas.
- **Done when**: the rule diagnostic is gone, the build passes, and the two popovers still work.
