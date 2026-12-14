import { TotalRow } from '@/components/domain/TotalRow.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { HOLD_MINUTES } from '@/domain/hold.ts'
import type { SelectedSeatGroup } from '../../utils/groupSelectedSeats.ts'
import { EmptySelection } from './EmptySelection.tsx'
import { SelectionGroupList } from './SelectionGroupList.tsx'

interface Props {
  groups: SelectedSeatGroup[]
  totalCents: number
  holding: boolean
  onHold: () => void
  onClear: () => void
}

/** Summary of the seats being picked, with the button that holds them. */
export function SelectionPanel({ groups, totalCents, holding, onHold, onClear }: Props) {
  if (!groups.length) return <EmptySelection />
  return (
    <div>
      <SelectionGroupList groups={groups} />
      <TotalRow label="Total" cents={totalCents} animated className="mt-5 border-hairline" />
      <Button size="lg" className="mt-5 w-full" onClick={onHold} disabled={holding}>
        {holding ? 'Reserving…' : `Hold seats for ${HOLD_MINUTES}:00`}
      </Button>
      <Button variant="ghost" className="mt-1 w-full text-ink-2" onClick={onClear} disabled={holding}>
        Clear selection
      </Button>
      <p className="mt-3 text-center text-xs leading-relaxed text-ink-3">Seats stay reserved for {HOLD_MINUTES} minutes while you pay. The final price is calculated on our server.</p>
    </div>
  )
}
