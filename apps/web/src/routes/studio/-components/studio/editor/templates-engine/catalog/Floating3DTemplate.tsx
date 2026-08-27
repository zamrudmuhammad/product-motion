import { Sparkle } from '@phosphor-icons/react'
import type { TemplateProps } from '../types'

export function Floating3DTemplate({ aspectRatio }: TemplateProps) {
  return (
    <div className="relative flex size-full flex-col items-center justify-center p-6 text-center text-white select-none">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-white/10 shadow-lg backdrop-blur-md">
        <Sparkle className="size-7 text-white/90" />
      </div>

      <div className="mt-4 space-y-1">
        <h3 className="text-sm font-bold tracking-tight text-white">Floating 3D Canvas</h3>
        <p className="max-w-[200px] text-[11px] text-white/60">
          Floating product cards with dynamic soft shadows
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1.5">
        <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] text-white/80">
          Ratio: {aspectRatio}
        </span>
        <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[9px] font-medium text-blue-400">
          8s Duration
        </span>
      </div>
    </div>
  )
}
export default Floating3DTemplate
