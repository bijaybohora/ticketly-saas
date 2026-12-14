import { animate, useMotionValue, useTransform, motion } from 'motion/react'
import { useEffect } from 'react'
import { formatUsd } from '../../lib/money.ts'

/** Price that counts smoothly to its new value, like the totals in Apple's store. */
export function AnimatedPrice({ cents, className }: { cents: number; className?: string }) {
  const value = useMotionValue(cents)
  const text = useTransform(value, (v) => formatUsd(Math.round(v)))
  useEffect(() => {
    const controls = animate(value, cents, { duration: 0.45, ease: [0.28, 0.11, 0.32, 1] })
    return () => controls.stop()
  }, [cents, value])
  return <motion.span className={className}>{text}</motion.span>
}
