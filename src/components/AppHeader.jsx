import { AppBar } from '@mui/material'
import { BellRing, Menu, UserCircle2 } from 'lucide-react'

export default function AppHeader({ currentUser, onMenuOpen }) {
  return (
    <AppBar position="static" color="transparent" elevation={0} sx={{ backgroundColor: '#fff', borderBottom: '1px solid #e2e8f0' }}>
      <div className="flex items-center justify-between px-4 py-3">
        <button aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 lg:hidden" onClick={onMenuOpen}>
          <Menu size={20} />
        </button>
        <div className="ml-auto flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100"><BellRing size={18} /></div>
          <p className="hidden text-sm font-semibold sm:block">{currentUser.fullName}</p>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100"><UserCircle2 size={20} /></div>
        </div>
      </div>
    </AppBar>
  )
}
