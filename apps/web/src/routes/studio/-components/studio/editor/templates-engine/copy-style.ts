import type { CSSProperties } from 'react'
import type { CanvasZone, CopyCase, CopyItemId, CopyStyle, TemplateElementLayout } from './types'

export const COPY_FONT_OPTIONS = [
  { id: 'DM Sans Variable, sans-serif', label: 'DM Sans' },
  { id: 'Inter, sans-serif', label: 'Inter' },
  { id: 'Georgia, serif', label: 'Georgia' },
  { id: 'ui-monospace, monospace', label: 'Mono' },
] as const

export const COPY_WEIGHT_OPTIONS = [
  { id: 400, label: 'Regular' },
  { id: 500, label: 'Medium' },
  { id: 600, label: 'Semibold' },
  { id: 700, label: 'Bold' },
  { id: 800, label: 'ExtraBold' },
  { id: 900, label: 'Black' },
] as const

export const COPY_SIZE_OPTIONS = [
  10, 11, 12, 13, 14, 15, 16, 20, 24, 32, 36, 40, 48, 64, 96, 128,
] as const

export const COPY_LINE_HEIGHT_OPTIONS = [
  { id: 'auto', label: 'Auto' },
  { id: 1, label: '1×' },
  { id: 1.2, label: '1.2×' },
  { id: 1.4, label: '1.4×' },
  { id: 1.5, label: '1.5×' },
  { id: 1.75, label: '1.75×' },
  { id: 2, label: '2×' },
] as const

export const COPY_STYLE_DEFAULTS: Record<CopyItemId, Required<CopyStyle>> = {
  title: {
    fontFamily: 'DM Sans Variable, sans-serif',
    fontWeight: 700,
    fontSize: 24,
    lineHeight: 'auto',
    letterSpacingPct: 0,
    align: 'center',
    valign: 'top',
    decoration: 'none',
    textCase: 'none',
    color: '#FFFFFF',
    display: 'text',
  },
  cta: {
    fontFamily: 'DM Sans Variable, sans-serif',
    fontWeight: 800,
    fontSize: 11,
    lineHeight: 'auto',
    letterSpacingPct: 8,
    align: 'center',
    valign: 'middle',
    decoration: 'none',
    textCase: 'uppercase',
    color: '#111111',
    display: 'button',
  },
  clipart_badge: {
    fontFamily: 'DM Sans Variable, sans-serif',
    fontWeight: 800,
    fontSize: 10,
    lineHeight: 'auto',
    letterSpacingPct: 4,
    align: 'left',
    valign: 'top',
    decoration: 'none',
    textCase: 'uppercase',
    color: '#FFFFFF',
    display: 'button',
  },
  product_headline: {
    fontFamily: 'DM Sans Variable, sans-serif',
    fontWeight: 700,
    fontSize: 9,
    lineHeight: 'auto',
    letterSpacingPct: 0,
    align: 'left',
    valign: 'top',
    decoration: 'none',
    textCase: 'uppercase',
    color: '#000000',
    display: 'text',
  },
  product_desc: {
    fontFamily: 'DM Sans Variable, sans-serif',
    fontWeight: 500,
    fontSize: 10,
    lineHeight: 'auto',
    letterSpacingPct: 0,
    align: 'left',
    valign: 'top',
    decoration: 'none',
    textCase: 'none',
    color: '#525252',
    display: 'text',
  },
}

export function resolveCopyStyle(
  id: CopyItemId,
  layout?: TemplateElementLayout,
): Required<CopyStyle> {
  return { ...COPY_STYLE_DEFAULTS[id], ...layout?.copyStyles?.[id] }
}

export function formatCopyText(text: string, textCase: CopyCase = 'none') {
  if (textCase === 'uppercase') return text.toUpperCase()
  if (textCase === 'lowercase') return text.toLowerCase()
  if (textCase === 'capitalize') {
    return text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
  }
  return text
}

export function productTypeInherit(zone: CanvasZone): Record<
  'product_headline' | 'product_desc',
  { fontWeight: number; fontSize: number; color: string }
> {
  if (zone === 'product_card') {
    return {
      product_headline: { fontWeight: 700, fontSize: 9, color: '#000000' },
      product_desc: { fontWeight: 500, fontSize: 10, color: '#525252' },
    }
  }
  return {
    product_headline: { fontWeight: 700, fontSize: 14, color: '#FFFFFF' },
    product_desc: { fontWeight: 500, fontSize: 12, color: '#CCCCCC' },
  }
}

export function copyTypeOverrideCss(
  id: CopyItemId,
  layout?: TemplateElementLayout,
): CSSProperties | undefined {
  const patch = layout?.copyStyles?.[id]
  if (!patch) return undefined
  return {
    fontWeight: patch.fontWeight,
    fontSize: patch.fontSize ? `${patch.fontSize}px` : undefined,
    color: patch.color,
  }
}

export function copyStyleToCss(style: CopyStyle): CSSProperties {
  const transform =
    style.textCase === 'uppercase' ||
    style.textCase === 'lowercase' ||
    style.textCase === 'capitalize'
      ? style.textCase
      : undefined
  return {
    fontFamily: style.fontFamily,
    fontWeight: style.fontWeight,
    fontSize: style.fontSize ? `${style.fontSize}px` : undefined,
    lineHeight: style.lineHeight === 'auto' || style.lineHeight == null ? 'normal' : style.lineHeight,
    letterSpacing:
      style.letterSpacingPct == null ? undefined : `${style.letterSpacingPct / 100}em`,
    textAlign: style.align,
    textDecoration: style.decoration && style.decoration !== 'none' ? style.decoration : 'none',
    textTransform: transform,
    fontVariant: style.textCase === 'small-caps' ? 'small-caps' : undefined,
    color: style.color,
  }
}
