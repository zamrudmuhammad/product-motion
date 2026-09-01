import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ArrowCounterClockwise, ArrowRight } from '@phosphor-icons/react'

import { Button } from '@product-show/ui/components/button'
import { StudioSidebar, type StudioTabId } from './common/StudioSidebar'
import { AspectRatioPicker } from './editor/aspect-ratio-picker'
import {
  CanvasPanel,
  LeftPanel,
  RightPanel,
  TimelinePanel,
  clampDurationSec,
  type PreviewFps,
} from './editor'
import { FeedbackView } from './feedback/FeedbackView'
import { OverviewView } from './overview/OverviewView'
import { ProjectsView } from './projects/ProjectsView'
import {
  migrateLayoutConfig,
  migrateProductBadges,
  TEMPLATE_REGISTRY,
  type AspectRatioType,
  type CopyItemId,
  type ProductItemData,
  type TemplateElementLayout,
} from './editor/templates-engine'

const INITIAL_PRODUCTS: ProductItemData[] = [
  {
    id: 'p1',
    headline: 'WHAT HAPPENED TO GOD',
    description: '"Mazisme" Beanie',
    image: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=400&q=80',
  },
  {
    id: 'p2',
    headline: 'NIKE',
    description: 'Air Max 95 OG - Black/Neon',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80',
  },
  {
    id: 'p3',
    headline: 'UNDERCOVER',
    description: 'Life Crisis Teddy Plush',
    image: 'https://images.unsplash.com/photo-1559563458-527698bf5295?w=400&q=80',
  },
]

const INITIAL_LAYOUT_CONFIG: TemplateElementLayout = migrateLayoutConfig({
  slots: {
    title: 'header',
    logo: 'footer',
    product_info: 'product_card',
    clipart_badge: 'product_card',
    cta: 'product_card',
  },
  clipartBadge: 'none',
  customTitleText: 'Headline',
  customBrandText: 'COMPLEX',
  ctaText: 'Shop Now',
  brandMarkMode: 'text',
  cardPreset: 'full_image',
  contentScale: 1,
})

const STORAGE_KEY_PRODUCTS = 'product_show_studio_products'
const STORAGE_KEY_LAYOUT = 'product_show_studio_layout'
const STORAGE_KEY_PREVIEW_FPS = 'product_show_studio_preview_fps'

type EditorSnap = {
  products: ProductItemData[]
  layoutConfig: TemplateElementLayout
  backgroundStyle: CSSProperties
  activeTemplateId: string
}

function StudioHeaderUndoRedo({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    setHost(document.getElementById('studio-header-undo'))
  }, [])
  if (!host) return null
  const buttonClass =
    'flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30'
  return createPortal(
    <>
      <button type="button" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={onUndo} className={buttonClass}>
        <ArrowCounterClockwise className="size-4" />
      </button>
      <button type="button" aria-label="Redo" title="Redo" disabled={!canRedo} onClick={onRedo} className={buttonClass}>
        <ArrowCounterClockwise className="size-4 -scale-x-100" />
      </button>
    </>,
    host,
  )
}

function StudioHeaderRight({
  value,
  onChange,
}: {
  value: AspectRatioType
  onChange: (next: AspectRatioType) => void
}) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    setHost(document.getElementById('studio-header-right'))
  }, [])
  if (!host) return null
  return createPortal(
    <div className="inline-flex overflow-hidden rounded-full shadow-sm">
      <AspectRatioPicker
        value={value}
        onChange={onChange}
        showCaret={false}
        className="shrink-0 h-9 rounded-none rounded-l-full border-0 bg-white px-4 text-[11px] font-medium text-primary outline-none transition-colors hover:bg-white focus-visible:ring-0"
      />
      <Button
        size="default"
        className="shrink-0 h-9 rounded-none rounded-r-full border-0 bg-blue-600 px-4 text-[11px] font-medium text-white transition-colors hover:bg-blue-700 focus-visible:ring-0"
      >
        <span>Export</span>
        <ArrowRight className="size-4" data-icon="inline-end" />
      </Button>
    </div>,
    host
  )
}

function readPreviewFps(): PreviewFps {
  if (typeof window === 'undefined') return 60
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY_PREVIEW_FPS))
    return saved === 30 ? 30 : 60
  } catch {
    return 60
  }
}

export function StudioPage() {
  const [activeTab, setActiveTab] = useState<StudioTabId>('editor')
  const [displayTab, setDisplayTab] = useState<StudioTabId>('editor')
  const [fadeState, setFadeState] = useState<'in' | 'out'>('in')

  // Global Editor State with LocalStorage Persistence
  const [activeTemplateId, setActiveTemplateId] = useState('shuffle-one')
  const [products, setProducts] = useState<ProductItemData[]>(INITIAL_PRODUCTS)

  const [layoutConfig, setLayoutConfig] = useState<TemplateElementLayout>(INITIAL_LAYOUT_CONFIG)

  // Hydrate persisted state after mount — SSR-safe (avoids server/client hydration mismatch
  // from reading localStorage in the useState initializer).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LAYOUT)
      if (saved) setLayoutConfig(migrateLayoutConfig(JSON.parse(saved)))
    } catch {
      // ignore corrupt layout
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PRODUCTS)
      if (saved) {
        let clipart: string | undefined
        try {
          clipart = JSON.parse(localStorage.getItem(STORAGE_KEY_LAYOUT) || '{}')?.clipartBadge
        } catch {
          clipart = undefined
        }
        setProducts(migrateProductBadges(JSON.parse(saved), clipart))
      }
    } catch {
      // ignore corrupt products
    }
  }, [])

  const [backgroundStyle, setBackgroundStyle] = useState<CSSProperties>({ background: '#000000' })
  const [highlightedCopyId, setHighlightedCopyId] = useState<CopyItemId | null>(null)
  const [currentTimeSec, setCurrentTimeSec] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [previewFps, setPreviewFps] = useState<PreviewFps>(readPreviewFps)
  const [durationSec, setDurationSec] = useState(
    () => TEMPLATE_REGISTRY['shuffle-one']?.durationSec ?? 6,
  )
  const [aspectRatio, setAspectRatio] = useState<AspectRatioType>('9:16')
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const snapRef = useRef<EditorSnap>({
    products,
    layoutConfig,
    backgroundStyle,
    activeTemplateId,
  })
  snapRef.current = {
    products,
    layoutConfig,
    backgroundStyle,
    activeTemplateId,
  }
  const pastRef = useRef<EditorSnap[]>([])
  const futureRef = useRef<EditorSnap[]>([])
  const applyingHistoryRef = useRef(false)

  const cloneSnap = (snap: EditorSnap): EditorSnap => ({
    products: structuredClone(snap.products),
    layoutConfig: structuredClone(snap.layoutConfig),
    backgroundStyle: { ...snap.backgroundStyle },
    activeTemplateId: snap.activeTemplateId,
  })

  const syncHistoryButtons = () => {
    setCanUndo(pastRef.current.length > 0)
    setCanRedo(futureRef.current.length > 0)
  }

  const commitHistory = () => {
    if (applyingHistoryRef.current) return
    pastRef.current = [...pastRef.current.slice(-49), cloneSnap(snapRef.current)]
    futureRef.current = []
    syncHistoryButtons()
  }

  const applySnap = (snap: EditorSnap) => {
    applyingHistoryRef.current = true
    setProducts(snap.products)
    setLayoutConfig(snap.layoutConfig)
    setBackgroundStyle(snap.backgroundStyle)
    setActiveTemplateId(snap.activeTemplateId)
    queueMicrotask(() => {
      applyingHistoryRef.current = false
    })
  }

  const undo = () => {
    const past = pastRef.current
    if (past.length === 0) return
    const prev = past[past.length - 1]
    pastRef.current = past.slice(0, -1)
    futureRef.current = [cloneSnap(snapRef.current), ...futureRef.current]
    applySnap(prev)
    syncHistoryButtons()
  }

  const redo = () => {
    const future = futureRef.current
    if (future.length === 0) return
    const next = future[0]
    futureRef.current = future.slice(1)
    pastRef.current = [...pastRef.current, cloneSnap(snapRef.current)]
    applySnap(next)
    syncHistoryButtons()
  }

  // Auto-sync products to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(products))
    } catch (e) {
      console.warn('Gagal menyimpan produk ke LocalStorage', e)
    }
  }, [products])

  // Auto-sync layout & logo to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LAYOUT, JSON.stringify(layoutConfig))
    } catch (e) {
      console.warn('Gagal menyimpan layout config ke LocalStorage', e)
    }
  }, [layoutConfig])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PREVIEW_FPS, String(previewFps))
    } catch (e) {
      console.warn('Gagal menyimpan preview FPS ke LocalStorage', e)
    }
  }, [previewFps])

  // Product CRUD State Handlers
  const handleUpdateProduct = (id: string, patch: Partial<ProductItemData>) => {
    commitHistory()
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }

  const handleAddProduct = () => {
    const newId = `p${Date.now()}`
    const newItem: ProductItemData = {
      id: newId,
      headline: 'NEW PRODUCT',
      description: 'Product Description',
      image: undefined,
    }
    commitHistory()
    setProducts((prev) => [...prev, newItem])
  }

  const handleDeleteProduct = (id: string) => {
    if (products.length <= 1) return
    commitHistory()
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }

  const handleReorderProducts = (newProducts: ProductItemData[]) => {
    commitHistory()
    setProducts(newProducts)
  }

  const handleResetProducts = () => {
    commitHistory()
    setProducts(migrateProductBadges(structuredClone(INITIAL_PRODUCTS), layoutConfig.clipartBadge))
  }

  const handleUpdateLayout = (patch: Partial<TemplateElementLayout>) => {
    commitHistory()
    setLayoutConfig((prev) => ({ ...prev, ...patch }))
  }

  const handleBackgroundChange = (style: CSSProperties) => {
    commitHistory()
    setBackgroundStyle(style)
  }

  const handleAspectRatioChange = (next: AspectRatioType) => {
    if (next === aspectRatio) return
    setAspectRatio(next)
  }

  const applyDuration = (next: number) => {
    const duration = clampDurationSec(next)
    setDurationSec(duration)
    setCurrentTimeSec((prev) => (prev >= duration ? 0 : prev))
  }

  const handleSelectTemplate = (templateId: string) => {
    if (templateId === activeTemplateId) return
    commitHistory()
    setActiveTemplateId(templateId)
    applyDuration(TEMPLATE_REGISTRY[templateId]?.durationSec ?? 6)
  }

  const undoRef = useRef(undo)
  const redoRef = useRef(redo)
  const displayTabRef = useRef(displayTab)
  undoRef.current = undo
  redoRef.current = redo
  displayTabRef.current = displayTab

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          Boolean(target.closest('input, textarea, select, [contenteditable="true"]')))
      if (typing) return
      if (
        (event.key === ' ' || event.code === 'Space') &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        if (event.repeat || displayTabRef.current !== 'editor') return
        event.preventDefault()
        event.stopPropagation()
        document
          .querySelectorAll('[data-slot="dropdown-menu-trigger"][data-state="open"]')
          .forEach((el) => (el as HTMLElement).click())
        setIsPlaying((playing) => !playing)
        return
      }
      if (!(event.metaKey || event.ctrlKey)) return
      if (event.key === 'z' && !event.shiftKey) {
        event.preventDefault()
        undoRef.current()
        return
      }
      if ((event.key === 'z' && event.shiftKey) || event.key === 'y') {
        event.preventDefault()
        redoRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  // Timeline Playback Loop
  useEffect(() => {
    if (!isPlaying) return

    const frameDur = 1 / previewFps
    let rafId = 0
    let lastMs = performance.now()
    let carrySec = 0

    const tick = (nowMs: number) => {
      const elapsed = Math.min(0.1, (nowMs - lastMs) / 1000)
      lastMs = nowMs
      carrySec += elapsed

      if (carrySec >= frameDur) {
        const steps = Math.floor(carrySec / frameDur)
        carrySec -= steps * frameDur
        const delta = steps * frameDur
        setCurrentTimeSec((prev) => {
          const next = prev + delta
          return next >= durationSec ? next % durationSec : next
        })
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [isPlaying, durationSec, previewFps])

  const handleSelectTab = (newTab: StudioTabId) => {
    if (newTab === activeTab) return
    setFadeState('out')
    setActiveTab(newTab)
    setTimeout(() => {
      setDisplayTab(newTab)
      setFadeState('in')
    }, 150)
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[#eeeeee]">
      <StudioHeaderUndoRedo canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} />
      <StudioHeaderRight value={aspectRatio} onChange={handleAspectRatioChange} />
      <StudioSidebar activeTab={activeTab} onSelectTab={handleSelectTab} />
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden p-3 pb-[1.375rem]">
        <div
          className={`flex min-h-0 flex-1 overflow-hidden transition-[opacity,transform] duration-150 ease-out ${
            fadeState === 'in'
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-1 scale-[0.995] pointer-events-none'
          }`}
        >
          {displayTab === 'editor' ? (
            <div className="flex min-h-0 flex-1 gap-2.5 overflow-hidden pl-2.5">
              <LeftPanel
                products={products}
                onUpdateProduct={handleUpdateProduct}
                onAddProduct={handleAddProduct}
                onDeleteProduct={handleDeleteProduct}
                onReorderProducts={handleReorderProducts}
                onResetProducts={handleResetProducts}
                selectedTemplateId={activeTemplateId}
                onSelectTemplate={handleSelectTemplate}
              />
              <CanvasPanel
                activeTemplateId={activeTemplateId}
                products={products}
                layoutConfig={layoutConfig}
                backgroundStyle={backgroundStyle}
                currentTimeSec={currentTimeSec}
                durationSec={durationSec}
                isPlaying={isPlaying}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                highlightedCopyId={highlightedCopyId}
                aspectRatio={aspectRatio}
                onUpdateLayout={handleUpdateLayout}
                onUpdateProduct={handleUpdateProduct}
                onSelect={setHighlightedCopyId}
              />
              <RightPanel
                layoutConfig={layoutConfig}
                onUpdateLayout={handleUpdateLayout}
                products={products}
                onUpdateProduct={handleUpdateProduct}
                onHighlightCopy={setHighlightedCopyId}
                onBackgroundChange={handleBackgroundChange}
                selectedItemId={highlightedCopyId}
              />
            </div>
          ) : (
            <div className="flex flex-1 justify-center overflow-hidden">
              <div className="flex w-full max-w-[1024px] flex-1 overflow-hidden">
                {displayTab === 'overview' && <OverviewView />}
                {displayTab === 'projects' && <ProjectsView />}
                {displayTab === 'feedback' && <FeedbackView />}
              </div>
            </div>
          )}
        </div>

        {displayTab === 'editor' && (
          <div
            className={`shrink-0 px-2.5 ${
              fadeState === 'in'
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            <TimelinePanel
              currentTimeSec={currentTimeSec}
              durationSec={durationSec}
              previewFps={previewFps}
              onPreviewFpsChange={setPreviewFps}
              onDurationChange={applyDuration}
              onSeek={(time) => setCurrentTimeSec(time)}
              layoutConfig={layoutConfig}
              onUpdateLayout={handleUpdateLayout}
              products={products}
              onUpdateProduct={handleUpdateProduct}
              onReplaceProducts={setProducts}
              onHoldDragStart={commitHistory}
              onHighlightCopy={setHighlightedCopyId}
            />
          </div>
        )}
      </div>
    </div>
  )
}
