import { motion } from 'motion/react'

/** Thin animated bar. `percent` is 0-100, `color` any CSS colour. Decorative: pair it with text. */
export function ProgressBar({ percent, color }: { percent: number; color: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.06]" aria-hidden="true">
      <motion.div
        className="h-full rounded-full"
        initial={{ width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ duration: 0.8, ease: [0.28, 0.11, 0.32, 1] }}
        style={{ background: color }}
      />
    </div>
  )
}
