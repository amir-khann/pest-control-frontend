import { useState } from 'react'
import { AppBar } from '@mui/material'
import {
  BellRing,
  LayoutDashboard,
  BriefcaseBusiness,
  Building2,
  ShieldCheck,
  QrCode,
  Map,
  ClipboardCheck,
  FileText,
  ClipboardList,
  BarChart3,
  Plus,
  UserCircle2,
  Users,
  LogOut,
  Menu,
} from 'lucide-react'
import { BrowserRouter, Navigate, NavLink, Route, Routes, Link, useLocation, useNavigate } from 'react-router-dom'
import { AppProvider, useApp } from '../contexts/AppContext'
import logoImage from '../assets/hero.png'
import { LoginPage } from './AuthPages'
import { DashboardPage } from './DashboardPages'
import { BuildingsPage, BuildingDetailPage, ClientDeviceDetailsPage, RbsDetailPage } from './BuildingPages'
import { RecordsPage, TreatmentHistoryPage } from './RecordPages'
import { TechniciansPage, ReportsPage } from './StaffPages'
import { NewInspectionPage, MyInspectionsPage, AssignedBuildingsPage, ProfilePage } from './TechnicianPages'
import { ClientsPage, TrapsPage, QrManagementPage, FloorMapsPage, TasksPage, ClientLocationsPage, ClientServicesPage } from './OperationsPagesMvp'

const adminNavigation = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Clients', path: '/clients', icon: BriefcaseBusiness },
  { label: 'Sites & Buildings', path: '/buildings', icon: Building2 },
  { label: 'Traps & Assets', path: '/traps', icon: ShieldCheck },
  { label: 'QR Management', path: '/qr-management', icon: QrCode },
  { label: 'Floor Plans & Maps', path: '/floor-maps', icon: Map },
  { label: 'Tasks & Services', path: '/tasks', icon: ClipboardCheck },
  { label: 'Inspection Records', path: '/records', icon: FileText },
  { label: 'Service History', path: '/history', icon: ClipboardList },
  { label: 'Technicians', path: '/technicians', icon: Users },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
]

const technicianNavigation = [
  { label: 'New Inspection', path: '/new-inspection', icon: Plus },
  { label: 'My Inspections', path: '/my-inspections', icon: ClipboardList },
  { label: 'Assigned Buildings', path: '/assigned-buildings', icon: Building2 },
  { label: 'Profile', path: '/profile', icon: UserCircle2 },
]

const clientNavigation = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Sites & Buildings', path: '/client-locations', icon: Building2 },
  { label: 'Trap Locations', path: '/floor-maps', icon: Map },
  { label: 'Service Activities', path: '/client-services', icon: ClipboardCheck },
  { label: 'Inspection Records', path: '/records', icon: FileText },
  { label: 'Service History', path: '/history', icon: ClipboardList },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
]

function AppShell() {
  const { currentUser, logout } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!currentUser) {
    const redirectPath = `${location.pathname}${location.search}`
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirectPath)}`} replace />
  }

  const navItems =
    currentUser.role === 'admin'
      ? adminNavigation
      : currentUser.role === 'technician'
        ? technicianNavigation
        : clientNavigation

  const homePath = currentUser.role === 'admin' ? '/dashboard' : currentUser.role === 'technician' ? '/new-inspection' : '/dashboard'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {sidebarOpen && (
          <button
            aria-label="Close navigation"
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 text-slate-100 shadow-2xl lg:static lg:z-auto lg:block lg:w-72 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-white">
                <img src={logoImage} alt="Halasco logo" className="h-8 w-8 object-contain" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Company</p>
                <h2 className="text-lg font-semibold">Halasco</h2>
              </div>
            </div>
          </div>

          <nav className="space-y-2 p-4">
            {navItems.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${
                    isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}

            <button
              onClick={handleLogout}
              className="mt-6 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-300 hover:bg-slate-800"
            >
              <LogOut size={18} />
              Logout
            </button>
          </nav>
        </aside>

        <div className="flex-1">
          <AppBar
            position="static"
            color="transparent"
            elevation={0}
            sx={{ backgroundColor: '#fff', borderBottom: '1px solid #e2e8f0' }}
          >
            <div className="flex items-center justify-between px-4 py-3">
              <button
                aria-label="Open menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={20} />
              </button>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                  <BellRing size={18} />
                </div>
                <p className="hidden text-sm font-semibold sm:block">{currentUser.fullName}</p>
              </div>
            </div>
          </AppBar>

          <main key={location.pathname} className="p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <Link to={homePath} className="font-medium text-slate-600 hover:text-blue-600">
                Home
              </Link>
              <span>/</span>
              <span className="text-slate-700">{location.pathname.replace('/', '') || 'dashboard'}</span>
            </div>

            <Routes>
              <Route path="/" element={<Navigate to={homePath} replace />} />
              <Route
                path="/dashboard"
                element={currentUser.role === 'technician' ? <Navigate to={homePath} replace /> : <DashboardPage />}
              />
              <Route path="/client-dashboard" element={<Navigate to="/dashboard" replace />} />
              <Route path="/client-locations" element={<ClientLocationsPage />} />
              <Route path="/client-services" element={<ClientServicesPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/buildings" element={<BuildingsPage />} />
              <Route path="/buildings/:buildingId" element={<BuildingDetailPage />} />
              <Route path="/traps" element={<TrapsPage />} />
              <Route path="/qr-management" element={<QrManagementPage />} />
              <Route path="/floor-maps" element={<FloorMapsPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/records" element={<RecordsPage />} />
              <Route path="/history" element={<TreatmentHistoryPage />} />
              <Route path="/technicians" element={<TechniciansPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/new-inspection" element={currentUser.role === 'technician' ? <NewInspectionPage /> : ['client_admin', 'client_viewer'].includes(currentUser.role) && new URLSearchParams(location.search).get('rbsId') ? <ClientDeviceDetailsPage rbsId={new URLSearchParams(location.search).get('rbsId')} /> : <Navigate to={homePath} replace />} />
              <Route path="/my-inspections" element={<MyInspectionsPage />} />
              <Route path="/assigned-buildings" element={<AssignedBuildingsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/rbs/:rbsId" element={<RbsDetailPage />} />
              <Route path="*" element={<Navigate to={homePath} replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<AppShell />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
