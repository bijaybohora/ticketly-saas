import { motion } from 'motion/react'

const EASE = [0.28, 0.11, 0.32, 1] as const

/** Landing headline above the event list. */
export function EventsHero() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-6 pt-14 text-center sm:px-6 sm:pt-20">
      <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold uppercase tracking-[0.14em] text-accent">
        Live events
      </motion.p>
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.6, ease: EASE }} className="mx-auto mt-3 max-w-3xl text-balance text-[44px] font-semibold leading-[1.05] tracking-tight sm:text-[64px]">
        Your seat. Held for you.
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.6, ease: EASE }} className="mx-auto mt-5 max-w-xl text-balance text-xl text-ink-2">
        Pick the exact seat, we reserve it for three minutes while you pay. No one else can take it.
      </motion.p>
    </section>
  )
}
