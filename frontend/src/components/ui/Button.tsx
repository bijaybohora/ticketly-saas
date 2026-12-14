import { motion, type HTMLMotionProps } from 'motion/react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '../../lib/cn.ts'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'md' | 'lg'

const base =
  'inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition-colors duration-200 disabled:opacity-40 disabled:pointer-events-none'
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover active:bg-accent-press',
  secondary: 'bg-accent-soft text-accent hover:bg-[#dcebff]',
  ghost: 'text-link hover:bg-black/[0.04]',
  danger: 'bg-bad-soft text-bad-ink hover:bg-[#ffdcd9]',
}
const sizes: Record<Size, string> = { md: 'h-10 px-5 text-[15px]', lg: 'h-12 px-7 text-[17px]' }
const style = (v: Variant, s: Size, extra?: string) => cn(base, variants[v], sizes[s], extra)

interface Common {
  variant?: Variant
  size?: Size
}

/** Pill button with Apple-style press feedback. */
export function Button({ variant = 'primary', size = 'md', className, ...props }: Common & HTMLMotionProps<'button'>) {
  return <motion.button whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={style(variant, size, className)} {...props} />
}

export function LinkButton({ variant = 'primary', size = 'md', className, ...props }: Common & LinkProps) {
  return (
    <motion.span whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="inline-flex">
      <Link className={style(variant, size, className)} {...props} />
    </motion.span>
  )
}
