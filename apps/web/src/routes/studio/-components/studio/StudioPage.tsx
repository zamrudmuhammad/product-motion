/*
 * Studio surface contract (impeccable)
 * THESIS: A focused, neutral workspace for assembling product videos from motion templates.
 * OWN-WORLD: Light neutral ground (bqoK preset), DM Sans, 0.875rem radius, soft borders,
 *            one primary action per zone, no nested cards, no glassmorphism.
 * STORY: User picks a template, sees an instant preview, tweaks a few properties, and exports.
 * FIRST VIEWPORT: Header (already in Shell), then a 3-column workspace
 *                  (templates / canvas / properties) plus a bottom timeline.
 * FORM: Three-column editor with a fixed bottom timeline.
 * FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review,
 *         the verdict, and DESIGN.md.
 */

import { useState } from 'react'

import {
  ArrowCounterClockwise,
  CaretRight,
  Clock,
  Image,
  Layout,
  MagnifyingGlass,
  Play,
  Plus,
  TextT,
} from '@phosphor-icons/react'

import { Button } from '@product-show/ui/components/button'

import previewTemporary from '../../preview-temporary.jpg'

export function StudioPage() {
  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[#fbfbfb]">
      <div className="flex flex-1 overflow-hidden">
        <TemplatesPanel />
        <CanvasPanel />
        <PropertiesPanel />
      </div>
      <TimelinePanel />
    </div>
  )
}

function TemplatesPanel() {
  return (
    <aside className="flex w-64 flex-col bg-[#fbfbfb]">
      <div className="flex h-12 items-center justify-between px-4">
        <span className="text-sm font-semibold">Templates</span>
        <div className="flex items-center rounded-md border bg-[#fbfbfb] px-2 py-1">
          <MagnifyingGlass className="size-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search"
            className="ml-1.5 w-24 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="space-y-2.5">
          <TemplateCard
            icon={<Layout className="size-4" />}
            title="Bento reveal"
            duration="6s"
            active
          />
          <TemplateCard
            icon={<Image className="size-4" />}
            title="Floating product"
            duration="8s"
          />
          <TemplateCard
            icon={<TextT className="size-4" />}
            title="Typography focus"
            duration="5s"
          />
          <TemplateCard
            icon={<Play className="size-4" />}
            title="Cinematic zoom"
            duration="10s"
          />
          <TemplateCard
            icon={<Clock className="size-4" />}
            title="Quick loop"
            duration="4s"
          />
        </div>
      </div>
    </aside>
  )
}

function TemplateCard({
  icon,
  title,
  duration,
  active = false,
}: {
  icon: React.ReactNode
  title: string
  duration: string
  active?: boolean
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border p-2.5 transition-colors ${
        active
          ? 'border-primary bg-primary/5'
          : 'border-border bg-card hover:bg-muted'
      }`}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{duration}</p>
      </div>
    </div>
  )
}

function RatioButton({ w, h, label, active = false }: { w: number; h: number; label: string; active?: boolean }) {
  const MAX_W = 28
  const MAX_H = 20
  const scale = Math.min(MAX_W / w, MAX_H / h)
  const iconW = Math.round(w * scale)
  const iconH = Math.round(h * scale)

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`relative flex h-10 w-10 flex-col items-center justify-center gap-1 rounded-md transition-colors ${
        active
          ? 'text-foreground'
          : 'text-muted-foreground/50 hover:bg-muted hover:text-foreground'
      }`}
    >
      {active && (
        <span className="absolute top-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary" />
      )}
      <div
        className={`rounded-[3px] border-2 ${active ? 'border-foreground' : 'border-current'}`}
        style={{ width: `${iconW}px`, height: `${iconH}px` }}
      />
      <span className="text-[10px] font-medium leading-none">{label}</span>
    </button>
  )
}

function CanvasPanel() {
  return (
    <section className="flex flex-1 flex-col rounded-lg bg-white">
      <div className="relative flex h-12 items-center px-4 pt-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowCounterClockwise className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowCounterClockwise className="size-4 -scale-x-100" />
          </button>
        </div>
        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
          <RatioButton w={16} h={9} label="16:9" active />
          <RatioButton w={9} h={16} label="9:16" />
          <RatioButton w={1} h={1} label="1:1" />
          <RatioButton w={4} h={5} label="4:5" />
          <RatioButton w={21} h={9} label="21:9" />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="relative flex aspect-[9/16] h-full max-h-full items-center justify-center overflow-hidden rounded-2xl border bg-black shadow-sm">
          <img src={previewTemporary} alt="Preview" className="absolute inset-0 m-auto h-[85%] w-[85%] object-contain opacity-80" />
        </div>
      </div>
    </section>
  )
}

function PropertiesPanel() {
  return (
    <aside className="flex w-72 flex-col bg-[#fbfbfb]">
      <div className="flex h-12 items-center px-4">
        <span className="text-sm font-semibold">Properties</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <AccordionSection title="Produk" defaultOpen>
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`rounded-lg border p-3 transition-colors ${
                  i === 0 ? 'border-primary bg-primary/5' : 'border-border bg-background'
                }`}
              >
                <div className="mb-3 aspect-video overflow-hidden rounded-md bg-gradient-to-br from-muted to-muted/40" />
                <div className="space-y-2">
                  <label className="block">
                    <span className="text-xs font-medium text-muted-foreground">Headline</span>
                    <input
                      type="text"
                      defaultValue={i === 0 ? 'Your product, in motion' : ''}
                      placeholder="Headline"
                      className="mt-1 w-full rounded-md border bg-background px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-muted-foreground">Deskripsi</span>
                    <input
                      type="text"
                      defaultValue={i === 0 ? 'Showcase every detail' : ''}
                      placeholder="Deskripsi"
                      className="mt-1 w-full rounded-md border bg-background px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    />
                  </label>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-3 text-sm text-muted-foreground transition-colors hover:bg-muted"
            >
              <Plus className="size-4" />
              Add product
            </button>
          </div>
        </AccordionSection>

        <AccordionSection title="Background">
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              <button type="button" className="size-8 rounded-md border border-border bg-black transition-colors hover:border-muted-foreground" />
              <button type="button" className="size-8 rounded-md border border-border bg-white transition-colors hover:border-muted-foreground" />
              <button type="button" className="size-8 rounded-md border border-border bg-gradient-to-br from-rose-200 to-orange-100 transition-colors hover:border-muted-foreground" />
              <button type="button" className="size-8 rounded-md border border-border bg-gradient-to-br from-sky-200 to-indigo-100 transition-colors hover:border-muted-foreground" />
            </div>
          </div>
        </AccordionSection>
      </div>
    </aside>
  )
}

function AccordionSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="border-b">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-3 text-sm font-medium transition-colors hover:text-foreground"
      >
        {title}
        <CaretRight
          className={`size-3.5 text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`}
          weight="bold"
        />
      </button>
      {open && <div className="pb-4">{children}</div>}
    </div>
  )
}

function TimelinePanel() {
  return (
    <div className="flex h-44 flex-col border-t bg-[#fbfbfb]">
      <div className="flex h-10 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <Button size="icon-xs" variant="ghost">
            <CaretRight className="size-3.5" weight="fill" />
          </Button>
          <span className="text-xs font-medium">00:00 / 00:06</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Scale</span>
          <input
            type="range"
            min="1"
            max="3"
            defaultValue="2"
            step="0.1"
            className="h-1.5 w-20 cursor-pointer appearance-none rounded-full bg-muted accent-foreground"
          />
        </div>
      </div>

      <div className="flex flex-1 items-center gap-1 overflow-x-auto px-4 py-3">
        {['Intro', 'Reveal', 'Product', 'Outro'].map((label, i) => (
          <div
            key={label}
            className="flex h-16 min-w-[8rem] flex-col justify-between rounded-md border bg-card p-2"
          >
            <span className="text-xs font-medium">{label}</span>
            <div className="flex items-center gap-1">
              {i === 0 && (
                <div className="h-2 w-2 rounded-full bg-foreground" />
              )}
              <div className="h-1.5 flex-1 rounded-full bg-muted" />
            </div>
          </div>
        ))}

        <button
          type="button"
          className="flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground transition-colors hover:bg-card"
        >
          <Plus className="size-4" />
          <span className="text-[10px]">Add</span>
        </button>
      </div>
    </div>
  )
}
