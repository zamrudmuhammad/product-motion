import { useState, useEffect } from 'react'

import { StudioSidebar, type StudioTabId } from './common/StudioSidebar'
import {
  CanvasPanel,
  LeftPanel,
  RightPanel,
  TimelinePanel,
} from './editor'
import { FeedbackView } from './feedback/FeedbackView'
import { OverviewView } from './overview/OverviewView'
import { ProjectsView } from './projects/ProjectsView'
import {
  migrateLayoutConfig,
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

const INITIAL_LAYOUT_CONFIG: TemplateElementLayout = {
  slots: {
    title: 'header',
    brand_logo: 'footer',
    product_headline: 'product_card',
  },
  clipartBadge: 'none',
  customTitleText: 'Accessories',
  customBrandText: 'COMPLEX',
}

const STORAGE_KEY_PRODUCTS = 'product_show_studio_products'
const STORAGE_KEY_LAYOUT = 'product_show_studio_layout'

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
      return saved ? JSON.parse(saved) : INITIAL_PRODUCTS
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

  const [currentTimeSec, setCurrentTimeSec] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const durationSec = 6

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

  // Timeline Playback Loop
  useEffect(() => {
    if (!isPlaying) return
    const stepMs = 50
    const interval = setInterval(() => {
      setCurrentTimeSec((prev) => {
        const next = prev + stepMs / 1000
        return next >= durationSec ? 0 : next
      })
    }, stepMs)
    return () => clearInterval(interval)
  }, [isPlaying, durationSec])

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
                layoutConfig={layoutConfig}
                onUpdateLayout={handleUpdateLayout}
              />
              <CanvasPanel
                activeTemplateId={activeTemplateId}
                products={products}
                layoutConfig={layoutConfig}
                currentTimeSec={currentTimeSec}
                durationSec={durationSec}
                isPlaying={isPlaying}
              />
              <RightPanel
                selectedTemplateId={activeTemplateId}
                onSelectTemplate={setActiveTemplateId}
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
        <TimelinePanel
          currentTimeSec={currentTimeSec}
          durationSec={durationSec}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onSeek={(time) => setCurrentTimeSec(time)}
        />
      )}
    </div>
  )
}
