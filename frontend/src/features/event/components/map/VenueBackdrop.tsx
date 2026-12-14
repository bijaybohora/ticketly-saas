import type { ComponentType } from 'react'
import type { VenueLayout } from '@/api/types.ts'

interface BackdropProps {
  /** Upper-cased label drawn on the focal area, e.g. "STAGE". */
  text: string
}

/** Stage at the top of an auditorium. */
function StageBackdrop({ text }: BackdropProps) {
  return (
    <>
      <path d="M310 0 H490 L520 58 Q400 74 280 58 Z" fill="#0071e3" />
      <text x="400" y="36" textAnchor="middle" fontSize="13" fontWeight="600" letterSpacing="6" fill="#fff">{text}</text>
    </>
  )
}

/** Pitch in the middle of a stadium. */
function PitchBackdrop({ text }: BackdropProps) {
  return (
    <>
      <ellipse cx="400" cy="290" rx="140" ry="87" fill="#e9f8ee" stroke="#b9e8c7" strokeWidth="2" />
      <g fill="none" stroke="#7fd69a" strokeWidth="1.5">
        <rect x="318" y="244" width="164" height="92" rx="4" />
        <line x1="400" y1="244" x2="400" y2="336" />
        <circle cx="400" cy="290" r="16" />
        <rect x="318" y="270" width="22" height="40" />
        <rect x="460" y="270" width="22" height="40" />
      </g>
      <text x="400" y="294" textAnchor="middle" fontSize="12" fontWeight="600" letterSpacing="4" fill="#1e8e3e" opacity="0.7">{text}</text>
    </>
  )
}

const BACKDROPS: Partial<Record<VenueLayout, ComponentType<BackdropProps>>> = {
  AUDITORIUM: StageBackdrop,
  STADIUM: PitchBackdrop,
}

/** What the sections face on the venue map: a stage or a pitch, depending on the layout. */
export function VenueBackdrop({ layout, label }: { layout: VenueLayout; label: string }) {
  const Backdrop = BACKDROPS[layout] ?? PitchBackdrop
  return <Backdrop text={label.toUpperCase()} />
}
