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
  | 'cta'

export interface LayoutItemDescriptor {
  id: LayoutItemId
  label: string
  zone: CanvasZone
  iconName?: string
}

export type ClipartBadge = 'none' | 'best_seller' | 'new_arrival' | 'discount_50' | 'limited_edition'

export type ZoneSpacingMode = 'spread' | 'compact'

export type BrandMarkMode = 'logo' | 'text'

export type CopyItemId = 'title' | 'cta' | 'clipart_badge' | 'product_headline' | 'product_desc'

export type CopyAlign = 'left' | 'center' | 'right' | 'justify'

export type CopyVAlign = 'top' | 'middle' | 'bottom'

export type CopyDecoration = 'none' | 'underline' | 'line-through'

export type CopyCase = 'none' | 'uppercase' | 'lowercase' | 'capitalize' | 'small-caps'

export type CopyDisplay = 'text' | 'button'

export interface CopyStyle {
  fontFamily?: string
  fontWeight?: number
  fontSize?: number
  lineHeight?: number | 'auto'
  letterSpacingPct?: number
  align?: CopyAlign
  valign?: CopyVAlign
  decoration?: CopyDecoration
  textCase?: CopyCase
  color?: string
  display?: CopyDisplay
}

export interface TemplateElementLayout {
  slots: Partial<Record<LayoutItemId, CanvasZone>>
  customTitleText?: string
  customBrandText?: string
  ctaText?: string
  brandLogoImage?: string
  brandMarkMode?: BrandMarkMode
  clipartBadge: ClipartBadge
  zoneSpacing?: ZoneSpacingMode
  layoutOrder?: LayoutItemId[]
  copyStyles?: Partial<Record<CopyItemId, CopyStyle>>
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
  highlightedCopyId?: CopyItemId | null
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
