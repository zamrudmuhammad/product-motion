import type { ProductItemData } from './types'

export const DEFAULT_XFADE_SEC = 0.4
export const MIN_XFADE_SEC = 0.15
export const MAX_XFADE_SEC = 2
export const XFADE_PRESETS_SEC = [0.2, 0.4, 0.6, 0.8, 1] as const

export function holdWeight(product: ProductItemData) {
  const w = product.holdWeight
  return Number.isFinite(w) && w! > 0 ? w! : 1
}

export function clampXfadeSec(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_XFADE_SEC
  return Math.min(MAX_XFADE_SEC, Math.max(MIN_XFADE_SEC, Math.round(value * 20) / 20))
}

function rawXfadeSec(product: ProductItemData) {
  const v = product.transitionSec
  if (Number.isFinite(v) && v! > 0) return clampXfadeSec(v!)
  return DEFAULT_XFADE_SEC
}

export function holdStartOffset(products: ProductItemData[]) {
  if (products.length === 0) return 0
  const v = products[0].holdStartOffset
  return Number.isFinite(v) && v! >= 0 ? v! : 0
}

export function holdEndOffset(products: ProductItemData[]) {
  const n = products.length
  if (n === 0) return 0
  const v = products[n - 1].holdEndOffset
  return Number.isFinite(v) && v! >= 0 ? v! : 0
}

function minHoldSec(count: number, availableSec: number) {
  if (count <= 1) return Math.max(0.08, availableSec / 3)
  return Math.max(0.08, availableSec / (count * 3))
}

export function xfadeSecs(products: ProductItemData[], durationSec: number) {
  const n = products.length
  const dur = durationSec > 0 ? durationSec : 1
  if (n <= 1) return products.map(() => 0)
  const startOffset = holdStartOffset(products)
  const endOffset = holdEndOffset(products)
  const minH = minHoldSec(n, Math.max(0, dur - startOffset - endOffset))
  const maxTotal = Math.max(0, dur - minH * n - startOffset - endOffset)
  const raw = products.map(rawXfadeSec)
  const sum = raw.reduce((a, b) => a + b, 0)
  if (sum <= maxTotal) return raw
  const scale = sum > 0 ? maxTotal / sum : 0
  return raw.map((x) => x * scale)
}

export function holdSecs(products: ProductItemData[], durationSec: number) {
  const dur = durationSec > 0 ? durationSec : 1
  const xfades = xfadeSecs(products, dur)
  const startOffset = holdStartOffset(products)
  const endOffset = holdEndOffset(products)
  const pool = Math.max(0, dur - xfades.reduce((a, b) => a + b, 0) - startOffset - endOffset)
  const weights = products.map(holdWeight)
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  return weights.map((w) => (w / sum) * pool)
}

export function timelineTrack(products: ProductItemData[], durationSec: number) {
  const holds = holdSecs(products, durationSec)
  const xfades = xfadeSecs(products, durationSec)
  const holdRanges = [] as { index: number; startSec: number; endSec: number; spanSec: number }[]
  const xfadeRanges = [] as { index: number; startSec: number; endSec: number; spanSec: number }[]
  let acc = holdStartOffset(products)
  for (let i = 0; i < products.length; i++) {
    const holdStart = acc
    acc += holds[i]
    holdRanges.push({ index: i, startSec: holdStart, endSec: acc, spanSec: holds[i] })
    const xStart = acc
    acc += xfades[i]
    xfadeRanges.push({ index: i, startSec: xStart, endSec: acc, spanSec: xfades[i] })
  }
  return { holdRanges, xfadeRanges }
}

export function productRanges(products: ProductItemData[], durationSec: number) {
  return timelineTrack(products, durationSec).holdRanges
}

export function productSlotAt(
  products: ProductItemData[],
  durationSec: number,
  timeSec: number,
) {
  const n = products.length
  const dur = durationSec > 0 ? durationSec : 1
  if (n === 0) return { index: 0, phase: 'hold' as const, localT: 0, startSec: 0, endSec: dur }
  const t = ((timeSec % dur) + dur) % dur
  const { holdRanges, xfadeRanges } = timelineTrack(products, dur)
  for (let i = 0; i < n; i++) {
    const hold = holdRanges[i]
    if (t < hold.startSec) {
      // gap before this product (lead-in on first product, or a rare gap between xfade and hold)
      break
    }
    if (t < hold.endSec) {
      return {
        index: i,
        phase: 'hold' as const,
        localT: hold.spanSec > 0 ? (t - hold.startSec) / hold.spanSec : 0,
        startSec: hold.startSec,
        endSec: hold.endSec,
      }
    }
    const xfade = xfadeRanges[i]
    if (t < xfade.endSec || i === n - 1) {
      return {
        index: i,
        phase: 'xfade' as const,
        localT: xfade.spanSec > 0 ? Math.min(1, Math.max(0, (t - xfade.startSec) / xfade.spanSec)) : 1,
        startSec: xfade.startSec,
        endSec: xfade.endSec,
      }
    }
  }
  const last = holdRanges[n - 1]
  return { index: n - 1, phase: 'hold' as const, localT: 1, startSec: last.startSec, endSec: last.endSec }
}

/** Move xfade `boundaryIndex` (start of transition). Hold A/B change; xfade length stays. */
export function moveHoldBoundary(
  products: ProductItemData[],
  durationSec: number,
  boundaryIndex: number,
  timeSec: number,
): ProductItemData[] {
  const n = products.length
  if (n < 2 || boundaryIndex < 0 || boundaryIndex >= n - 1) return products
  const { holdRanges, xfadeRanges } = timelineTrack(products, durationSec)
  const left = holdRanges[boundaryIndex]
  const right = holdRanges[boundaryIndex + 1]
  const xSpan = xfadeRanges[boundaryIndex].spanSec
  const blockStart = left.startSec
  const blockEnd = right.endSec
  const total = Math.max(0, blockEnd - blockStart - xSpan)
  const min = minHoldSec(2, total)
  let cut: number
  if (total < min * 2) {
    cut = blockStart + total / 2
  } else {
    const maxLeft = total - min
    cut = Math.min(blockStart + maxLeft, Math.max(blockStart + min, timeSec))
  }
  const nextHolds = holdSecs(products, durationSec)
  nextHolds[boundaryIndex] = cut - blockStart
  nextHolds[boundaryIndex + 1] = blockEnd - cut - xSpan
  return products.map((product, i) => ({ ...product, holdWeight: nextHolds[i] }))
}

export function setXfadeSec(
  products: ProductItemData[],
  index: number,
  seconds: number,
): ProductItemData[] {
  if (index < 0 || index >= products.length) return products
  const next = clampXfadeSec(seconds)
  return products.map((product, i) => (i === index ? { ...product, transitionSec: next } : product))
}

/** Move the start time of the first product. The lost time is taken from the last product hold. */
export function moveHoldStart(
  products: ProductItemData[],
  durationSec: number,
  timeSec: number,
): ProductItemData[] {
  const n = products.length
  if (n === 0) return products
  const track = timelineTrack(products, durationSec)
  const oldStartOffset = track.holdRanges[0].startSec
  const startOffset = Math.max(0, timeSec)
  const delta = startOffset - oldStartOffset
  if (Math.abs(delta) < 0.001) return products

  const xfades = xfadeSecs(products, durationSec)
  const xfadeSum = xfades.reduce((a, b) => a + b, 0)
  const endOffset = holdEndOffset(products)
  const pool = Math.max(0, durationSec - xfadeSum - startOffset - endOffset)
  const min = minHoldSec(n, pool)

  const holds = track.holdRanges.map((r) => r.spanSec)
  const maxDelta = Math.max(0, holds[n - 1] - min)
  // Allow negative deltas so the start handle can be dragged back left;
  // only cap the positive (rightward) direction at maxDelta.
  const clampedDelta = Math.min(delta, maxDelta)
  const finalStartOffset = Math.max(0, oldStartOffset + clampedDelta)
  holds[n - 1] -= finalStartOffset - oldStartOffset

  return products.map((product, i) => ({
    ...product,
    holdWeight: holds[i],
    holdStartOffset: i === 0 ? finalStartOffset : product.holdStartOffset,
    holdEndOffset: i === n - 1 ? endOffset : product.holdEndOffset,
  }))
}

/** Move the end time of the last product. The remaining time becomes the end gap. */
export function moveHoldEnd(
  products: ProductItemData[],
  durationSec: number,
  timeSec: number,
): ProductItemData[] {
  const n = products.length
  if (n === 0) return products
  const track = timelineTrack(products, durationSec)
  const last = track.holdRanges[n - 1]
  const xSpan = track.xfadeRanges[n - 1]?.spanSec ?? 0

  const startOffset = holdStartOffset(products)
  const endOffset = holdEndOffset(products)
  const xfades = xfadeSecs(products, durationSec)
  const xfadeSum = xfades.reduce((a, b) => a + b, 0)
  const pool = Math.max(0, durationSec - xfadeSum - startOffset - endOffset)
  const min = minHoldSec(n, pool)

  const minEnd = last.startSec + min
  const maxEnd = durationSec - xSpan
  const end = Math.min(Math.max(timeSec, minEnd), maxEnd)

  const holds = track.holdRanges.map((r) => r.spanSec)
  holds[n - 1] = end - last.startSec
  const newEndOffset = Math.max(0, durationSec - xSpan - end)

  return products.map((product, i) => ({
    ...product,
    holdWeight: holds[i],
    holdStartOffset: i === 0 ? startOffset : product.holdStartOffset,
    holdEndOffset: i === n - 1 ? newEndOffset : product.holdEndOffset,
  }))
}
