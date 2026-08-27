import { useState } from 'react'
import {
  ChatTeardropText,
  CheckCircle,
  PaperPlaneTilt,
  Smiley,
  SmileyMeh,
  SmileySad,
} from '@phosphor-icons/react'
import { Button } from '@product-show/ui/components/button'

export function FeedbackView() {
  // Simulasi user login (berbasis UI mock)
  const currentUser = {
    name: 'Alex Rivera',
    email: 'alex.rivera@productshow.app',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&q=80',
  }

  const [category, setCategory] = useState<'feature' | 'bug' | 'template' | 'general'>('feature')
  const [satisfaction, setSatisfaction] = useState<'happy' | 'neutral' | 'sad'>('happy')
  const [message, setMessage] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return
    setIsSubmitted(true)
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto rounded-lg bg-white p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between border-b border-border/40 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">Send Feedback</h2>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              Direct to Product Team
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Bantu kami meningkatkan Product Show dengan saran, ide fitur, atau laporan masalah
          </p>
        </div>
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ChatTeardropText className="size-5" />
        </div>
      </div>

      {isSubmitted ? (
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <CheckCircle className="size-12 text-emerald-500" weight="fill" />
          <h3 className="mt-3 text-base font-semibold text-foreground">Terima kasih atas feedback Anda!</h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Pesan Anda telah kami terima dan akan ditinjau langsung oleh tim pengembang kami.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setIsSubmitted(false)
              setMessage('')
            }}
            className="mt-6 text-xs"
          >
            Kirim Feedback Lain
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-xl space-y-5">
          {/* User Profile Card (Auto-filled) */}
          <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="size-10 rounded-full bg-gradient-to-br from-rose-300 via-orange-200 to-white ring-1 ring-border/50" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">{currentUser.name}</span>
                <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Logged In
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground truncate block">
                {currentUser.email}
              </span>
            </div>
          </div>

          {/* Feedback Category */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-2">
              Kategori Feedback
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'feature', label: 'Ide Fitur' },
                { id: 'template', label: 'Request Template' },
                { id: 'bug', label: 'Lapor Bug' },
                { id: 'general', label: 'Umum' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id as any)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    category === c.id
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border bg-white text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Experience Sentiment */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-2">
              Bagaimana pengalaman Anda memakai Studio?
            </label>
            <div className="flex items-center gap-2">
              {[
                { id: 'happy', icon: Smiley, label: 'Bagus', color: 'text-emerald-600 hover:bg-emerald-50' },
                { id: 'neutral', icon: SmileyMeh, label: 'Biasa', color: 'text-amber-600 hover:bg-amber-50' },
                { id: 'sad', icon: SmileySad, label: 'Kurang', color: 'text-rose-600 hover:bg-rose-50' },
              ].map((s) => {
                const Icon = s.icon
                const isSelected = satisfaction === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSatisfaction(s.id as any)}
                    className={`flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border bg-white text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon className="size-4" weight={isSelected ? 'fill' : 'regular'} />
                    {s.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Feedback Message */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Pesan & Detail Saran
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ceritakan apa yang bisa kami tingkatkan atau ide template baru yang Anda butuhkan..."
              className="w-full resize-none rounded-lg border border-border bg-white p-3 text-xs outline-none placeholder:text-muted-foreground focus:border-foreground"
            />
          </div>

          {/* Submit Action */}
          <div className="flex justify-end pt-2">
            <Button type="submit" size="sm" className="gap-2 px-5">
              <PaperPlaneTilt className="size-4" />
              Kirim Feedback
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
