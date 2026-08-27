export type AspectRatioType = '16:9' | '9:16' | '1:1' | '4:5' | '21:9'

export type TemplateCategory =
  | 'all'
  | 'ecommerce'
  | 'fashion'
  | 'social'
  | 'minimal'
  | 'cinematic'

// Zona Layout Standar Video: Header, Product Stage, Footer
export type CanvasZone = 'header' | 'product_card' | 'footer' | 'hidden'

export type LayoutItemId =
  | 'title'
  | 'clipart_badge'
  | 'product_info'
  | 'product_desc'
  | 'logo'

export interface LayoutItemDescriptor {
  id: LayoutItemId
  label: string
  zone: CanvasZone
  iconName?: string
}

export type ClipartBadge = 'none' | 'best_seller' | 'new_arrival' | 'discount_50' | 'limited_edition'

export type ZoneSpacingMode = 'spread' | 'compact'

export type BrandMarkMode = 'logo' | 'text'

export interface TemplateElementLayout {
  slots: Partial<Record<LayoutItemId, CanvasZone>>
  customTitleText?: string
  customBrandText?: string
  brandLogoImage?: string
  brandMarkMode?: BrandMarkMode
  clipartBadge: ClipartBadge
  zoneSpacing?: ZoneSpacingMode
  layoutOrder?: LayoutItemId[]
}

export interface ProductItemData {
  id: string
  headline: string
  description: string
  image?: string
  isHighlighted?: boolean
}

export interface TemplateProps {
  aspectRatio: AspectRatioType
  products?: ProductItemData[]
  layoutConfig?: TemplateElementLayout
  backgroundStyle?: React.CSSProperties
  currentTimeSec?: number
  durationSec?: number
  isPlaying?: boolean
}

export interface TemplateMetadata {
  id: string
  name: string
  category: TemplateCategory
  durationSec: number
  description: string
  aspectRatios: AspectRatioType[]
  tags: string[]
}
