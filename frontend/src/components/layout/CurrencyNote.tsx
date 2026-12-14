/** Reminds the user that every price is in US dollars. Hidden on small screens. */
export function CurrencyNote() {
  return (
    <span className="hidden rounded-full bg-black/[0.05] px-2.5 py-1 text-xs font-medium text-ink-2 md:inline" title="All prices are in US dollars">
      USD
    </span>
  )
}
