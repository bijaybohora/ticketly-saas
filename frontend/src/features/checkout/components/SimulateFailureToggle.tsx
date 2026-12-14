/** Demo-only checkbox that makes the next payment fail. */
export function SimulateFailureToggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-ink-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#0071e3]" />
      Demo: make this payment fail
    </label>
  )
}
