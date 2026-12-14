/** "Stage this way" strip above the seats. */
export function FocalPointBanner({ label }: { label: string }) {
  return <div className="mx-auto mt-7 max-w-md rounded-b-[60px] bg-accent-soft py-2 text-center text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">{label} this way</div>
}
