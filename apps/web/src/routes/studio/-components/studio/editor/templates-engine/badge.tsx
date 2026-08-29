import { Flame, Lightning, Percent, Sparkle, Star, Tag } from '@phosphor-icons/react'
import type { BadgeIcon, BadgeKind, ProductBadge } from './types'

const PRESET: Record<
  Exclude<BadgeKind, 'none'>,
  { bg: string; color: string; icon: BadgeIcon; label: string }
> = {
  best_seller: { bg: '#F43F5E', color: '#FFFFFF', icon: 'flame', label: 'Best Seller' },
  new_arrival: { bg: '#F59E0B', color: '#FFFFFF', icon: 'sparkle', label: 'New Drop' },
  discount_50: { bg: '#059669', color: '#FFFFFF', icon: 'tag', label: '50% OFF' },
  limited_edition: { bg: '#111111', color: '#FFFFFF', icon: 'none', label: 'Limited' },
  custom: { bg: '#262626', color: '#FFFFFF', icon: 'tag', label: 'Badge' },
}

export function resolveBadgeLook(badge: ProductBadge) {
  if (badge.kind === 'none') return null
  const preset = PRESET[badge.kind]
  return {
    bg: badge.bg || preset.bg,
    color: badge.color || preset.color,
    icon: badge.icon ?? preset.icon,
    label: badge.kind === 'custom' ? badge.text?.trim() || preset.label : preset.label,
    shape: badge.shape ?? 'button',
  }
}

export function BadgeIconMark({
  id,
  className = 'size-3.5',
}: {
  id: BadgeIcon
  className?: string
}) {
  if (id === 'none') return null
  const Icon =
    id === 'flame'
      ? Flame
      : id === 'sparkle'
        ? Sparkle
        : id === 'tag'
          ? Tag
          : id === 'star'
            ? Star
            : id === 'lightning'
              ? Lightning
              : Percent
  return <Icon className={className} weight="fill" />
}
