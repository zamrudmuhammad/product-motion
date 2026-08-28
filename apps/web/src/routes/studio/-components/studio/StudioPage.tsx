import { useEffect, useState, type CSSProperties } from 'react'

import { StudioSidebar, type StudioTabId } from './common/StudioSidebar'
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
})

const STORAGE_KEY_PRODUCTS = 'product_show_studio_products'
const STORAGE_KEY_LAYOUT = 'product_show_studio_layout'
const STORAGE_KEY_PREVIEW_FPS = 'product_show_studio_preview_fps'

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
  const [collapsed, setCollapsed] = useState(true)

  // Global Editor State with LocalStorage Persistence
  const [activeTemplateId, setActiveTemplateId] = useState('shuffle-one')
  const [products, setProducts] = useState<ProductItemData[]>(() => {
    if (typeof window === 'undefined') return INITIAL_PRODUCTS
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PRODUCTS)
      const parsed = saved ? (JSON.parse(saved) as ProductItemData[]) : INITIAL_PRODUCTS
      let clipart: string | undefined
      try {
        clipart = JSON.parse(localStorage.getItem(STORAGE_KEY_LAYOUT) || '{}')?.clipartBadge
      } catch {
        clipart = undefined
      }
      return migrateProductBadges(parsed, clipart)
    } catch {
      return INITIAL_PRODUCTS
    }
  })

  const [layoutConfig, setLayoutConfig] = useState<TemplateElementLayout>(() => {
    if (typeof window === 'undefined') return INITIAL_LAYOUT_CONFIG
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LAYOUT)
      return saved ? migrateLayoutConfig(JSON.parse(saved)) : INITIAL_LAYOUT_CONFIG
    } catch {
      return INITIAL_LAYOUT_CONFIG
    }
  })

  const [backgroundStyle, setBackgroundStyle] = useState<CSSProperties>({ background: '#000000' })
  const [highlightedCopyId, setHighlightedCopyId] = useState<CopyItemId | null>(null)
  const [currentTimeSec, setCurrentTimeSec] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [previewFps, setPreviewFps] = useState<PreviewFps>(readPreviewFps)
  const [durationSec, setDurationSec] = useState(
    () => TEMPLATE_REGISTRY['shuffle-one']?.durationSec ?? 6,
  )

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
    setProducts((prev) => [...prev, newItem])
  }

  const handleDeleteProduct = (id: string) => {
    if (products.length <= 1) return
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }

  const handleReorderProducts = (newProducts: ProductItemData[]) => {
    setProducts(newProducts)
  }

  const handleUpdateLayout = (patch: Partial<TemplateElementLayout>) => {
    setLayoutConfig((prev) => ({ ...prev, ...patch }))
  }

  const applyDuration = (next: number) => {
    const duration = clampDurationSec(next)
    setDurationSec(duration)
    setCurrentTimeSec((prev) => (prev >= duration ? 0 : prev))
  }

  const handleSelectTemplate = (templateId: string) => {
    setActiveTemplateId(templateId)
    applyDuration(TEMPLATE_REGISTRY[templateId]?.durationSec ?? 6)
  }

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
    <div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[#f5f5f5]">
      <div className="flex flex-1 gap-2.5 overflow-hidden p-3 pl-2">
        <StudioSidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />

        <div
          className={`flex flex-1 overflow-hidden transition-all duration-150 ease-out ${
            fadeState === 'in'
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-1 scale-[0.995] pointer-events-none'
          }`}
        >
          {displayTab === 'editor' ? (
            <div className="flex flex-1 gap-2.5 overflow-hidden">
              <LeftPanel
                products={products}
                onUpdateProduct={handleUpdateProduct}
                onAddProduct={handleAddProduct}
                onDeleteProduct={handleDeleteProduct}
                onReorderProducts={handleReorderProducts}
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
                highlightedCopyId={highlightedCopyId}
                onUpdateLayout={handleUpdateLayout}
              />
              <RightPanel
                layoutConfig={layoutConfig}
                onUpdateLayout={handleUpdateLayout}
                products={products}
                onUpdateProduct={handleUpdateProduct}
                onHighlightCopy={setHighlightedCopyId}
                onBackgroundChange={setBackgroundStyle}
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
      </div>

      {displayTab === 'editor' && (
        <div
          className={`transition-all duration-150 ease-out ${
            fadeState === 'in'
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-1 scale-[0.995] pointer-events-none'
          }`}
        >
          <TimelinePanel
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
            previewFps={previewFps}
            onPreviewFpsChange={setPreviewFps}
            onDurationChange={applyDuration}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSeek={(time) => setCurrentTimeSec(time)}
          />
        </div>
      )}
    </div>
  )
}
