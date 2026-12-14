import { LogOut, ShieldCheck } from 'lucide-react'
import { NavLink } from 'react-router-dom'

export default function AppSidebar({ open, navItems, onClose, onLogout }) {
  return (
    <>
      {open && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 text-slate-100 shadow-2xl transition-transform duration-200 lg:static lg:z-auto lg:block ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex items-center border-b border-slate-800 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600"><ShieldCheck size={22} /></div>
            <div><p className="text-xs uppercase tracking-[0.2em] text-slate-400">RBS</p><h2 className="text-lg font-semibold">Pest Control</h2></div>
          </div>
        </div>
        <nav className="space-y-2 p-4">
          {navItems.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
          <button type="button" onClick={onLogout} className="mt-6 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-300 hover:bg-slate-800">
            <LogOut size={18} />Logout
          </button>
        </nav>
      </aside>
    </>
  )
}
