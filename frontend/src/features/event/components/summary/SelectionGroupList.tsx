import { AnimatePresence, motion } from 'motion/react'
import { SeatTag } from '@/components/domain/SeatTag.tsx'
import { TierLineHeader } from '@/components/domain/TierLineHeader.tsx'
import type { SelectedSeatGroup } from '../../utils/groupSelectedSeats.ts'

/** SeatTag that can animate in and out. */
const MotionSeatTag = motion.create(SeatTag)

/** Selected seats grouped by tier. Groups and seats animate in and out as the selection changes. */
export function SelectionGroupList({ groups }: { groups: SelectedSeatGroup[] }) {
  return (
    <ul className="space-y-3">
      <AnimatePresence initial={false}>
        {groups.map((g) => (
          <motion.li key={g.tierId} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="rounded-2xl bg-surface p-4">
              <TierLineHeader tierName={g.tierName} seatCount={g.seats.length} cents={g.cents} />
              <div className="mt-2 flex flex-wrap gap-1.5">
                <AnimatePresence initial={false}>
                  {g.seats.map((s) => (
                    <MotionSeatTag key={s.id} tone="outline" layout initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}>
                      {s.label}
                    </MotionSeatTag>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}
