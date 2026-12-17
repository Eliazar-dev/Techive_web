import { useEffect, useState } from 'react'
import { X, Trophy, ArrowRight, Zap } from 'lucide-react'

const HIVECLASH_URL = 'https://hiveclash.techiveitsolution.co.ke'
const DISMISS_KEY = 'hc_announce_dismissed'

export default function HiveClashModal() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    try {
      if (!localStorage.getItem(DISMISS_KEY)) {
        const t = setTimeout(() => setShow(true), 1200)
        return () => clearTimeout(t)
      }
    } catch {}
  }, [])

  function close() {
    try { localStorage.setItem(DISMISS_KEY, '1') } catch {}
    setShow(false)
  }

  if (!show) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* gradient header */}
        <div className="relative bg-brand-grad px-6 pb-10 pt-8 text-center text-white">
          <button onClick={close} aria-label="Close" className="absolute right-4 top-4 rounded-full bg-white/20 p-1.5 hover:bg-white/30">
            <X size={18} />
          </button>
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
            <Trophy size={28} />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/80">New from Techive</p>
          <h2 className="mt-1 font-display text-3xl font-extrabold">HiveClash</h2>
          <p className="mt-1 text-sm text-white/90">Code. Clash. Climb the hive.</p>
        </div>
        {/* body overlaps header */}
        <div className="-mt-6 rounded-t-3xl bg-white px-6 pb-6 pt-2 text-center">
          <div className="mx-auto -mt-8 mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
            <Zap size={13} /> Something new just dropped
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            Online coding contests with <b>real prizes</b>, live leaderboards and proctored fairness.
            Compete solo or in teams — entries open now.
          </p>
          <a
            href={HIVECLASH_URL}
            target="_blank" rel="noopener noreferrer"
            className="btn-grad mt-5 inline-flex w-full items-center justify-center gap-2 !py-3"
            onClick={close}
          >
            Register for HiveClash <ArrowRight size={17} />
          </a>
          <button onClick={close} className="mt-3 text-xs font-semibold text-zinc-400 hover:text-zinc-600">
            Maybe later
          </button>
        </div>
      </div>
    </div>
  )
}
