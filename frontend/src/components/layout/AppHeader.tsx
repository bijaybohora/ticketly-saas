import type { ReactNode } from 'react'
import { BrandLink } from './BrandLink.tsx'
import { CurrencyNote } from './CurrencyNote.tsx'
import { MainNav } from './MainNav.tsx'

/** Sticky frosted header. The user switcher is passed in as a slot. */
export function AppHeader({ bookingsCount, userSwitcher }: { bookingsCount: number; userSwitcher: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-white/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-6">
          <BrandLink />
          <MainNav bookingsCount={bookingsCount} />
        </div>
        <div className="flex items-center gap-3">
          <CurrencyNote />
          {userSwitcher}
        </div>
      </div>
    </header>
  )
}
