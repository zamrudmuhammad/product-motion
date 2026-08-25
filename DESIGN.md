# Design

<!-- impeccable:design-schema 1 -->

## Visual world

Neutral, light, focused workspace for a product-show studio. The UI extends the shadcn/ui `bqoK` / `radix-nova` preset.

## Core tokens

- **Base color:** neutral
- **Style:** `radix-nova`
- **Sans font:** DM Sans Variable
- **Icon library:** Phosphor React
- **Base radius:** `0.875rem`
- **Cursor:** pointer on `button` and `[role="button"]`
- **Theme mode:** light default, dark via `.dark`

## Color strategy

Restrained: neutral ground with one accent (`--primary`, near-black in light, near-white in dark). UI surfaces use `background`, `card`, `muted`, and `border`. Text uses `foreground` and `muted-foreground`.

## Typography

- Body and UI copy: DM Sans, `text-sm`, comfortable line-height.
- Headings and panel titles: same face, `font-semibold`, with clear size steps.
- Display text on marketing/home surfaces: `text-4xl+`.

## Spacing and form

- Panels use generous internal padding (`p-4`, `p-6`) and 12–16px border-radius.
- Small controls (inputs, buttons) use `rounded-md` to `rounded-lg`.
- No nested cards: panels are bordered `bg-card` regions, not cards inside cards.
- Elevation: `shadow-sm` for the primary canvas; otherwise flat surfaces separated by borders and muted backgrounds.

## Components

- Button: `radix-nova` implementation from `packages/ui/src/components/button.tsx` (`data-slot`, `data-variant`, `data-size`).
- Inputs and sliders use native HTML controls styled with Tailwind, matching the neutral border/focus ring pattern.

## Responsive

- Studio layout collapses at `lg` and below: sidebars stack or hide; canvas stays central.
- For the initial prototype the workspace is desktop-first.
