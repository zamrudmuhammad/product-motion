export type AspectRatioType = '16:9' | '9:16' | '1:1' | '4:5' | '21:9'

export type TemplateCategory =
  | 'all'
  | 'ecommerce'
  | 'fashion'
  | 'social'
  | 'minimal'
  | 'cinematic'

export type CanvasZone = 'header' | 'product_card' | 'footer'

export type BuiltinLayoutId = 'title' | 'clipart_badge' | 'product_info' | 'logo' | 'cta'

export type LayoutNodeKind = BuiltinLayoutId | 'text' | 'image'

/** Built-in ids stay stable; custom text/image use UUID. */
export type LayoutItemId = string

export interface LayoutNode {
  id: LayoutItemId
  kind: LayoutNodeKind
  zone: CanvasZone
  hidden?: boolean
  text?: string
  imageUrl?: string
}

export interface LayoutItemDescriptor {
  id: LayoutItemId
  kind: LayoutNodeKind
  label: string
  zone: CanvasZone
  hidden?: boolean
}

export type ClipartBadge = 'none' | 'best_seller' | 'new_arrival' | 'discount_50' | 'limited_edition'

export type ZoneSpacingMode = 'spread' | 'compact'

export type CardPreset = 'classic' | 'full_image'

export type BrandMarkMode = 'logo' | 'text'

export type CopyItemId = string

export type CopyAlign = 'auto' | 'left' | 'center' | 'right' | 'justify'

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
  backgroundColor?: string
  display?: CopyDisplay
}

export interface TemplateElementLayout {
  nodes?: LayoutNode[]
  slots?: Partial<Record<string, CanvasZone>>
  customTitleText?: string
  customBrandText?: string
  ctaText?: string
  brandLogoImage?: string
  brandMarkMode?: BrandMarkMode
  clipartBadge: ClipartBadge
  zoneSpacing?: ZoneSpacingMode
  /** Classic = padded photo. Full image = photo fills the card, info sits on a white bar below. */
  cardPreset?: CardPreset
  layoutOrder?: LayoutItemId[]
  /** How many Card items sit above the product photo. Unset = first Produk Info / CTA. */
  cardTopCount?: number
  copyStyles?: Partial<Record<string, CopyStyle>>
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
  highlightedCopyId?: string | null
  onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void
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
