import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BrowserRouter,
  Navigate,
  NavLink,
  Route,
  Routes,
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import { useForm } from 'react-hook-form'
import {
  AppBar,
  Alert,
  Button,
  Card,
  CardContent,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import {
  AlertTriangle,
  BarChart3,
  BellRing,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MapPinned,
  Map,
  QrCode,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardCheck,
  Building,
  Plus,
  RefreshCcw,
  Settings,
  ShieldCheck,
  UserCircle2,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AppProvider, useApp } from './contexts/AppContext'
import QRCode from 'qrcode'
import { Html5Qrcode } from 'html5-qrcode'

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
  { label: 'Settings', path: '/settings', icon: Settings },
]

const technicianNavigation = [
  { label: 'New Inspection', path: '/new-inspection', icon: Plus },
  { label: 'My Inspections', path: '/my-inspections', icon: ClipboardList },
  { label: 'Assigned Buildings', path: '/assigned-buildings', icon: Building2 },
  { label: 'Profile', path: '/profile', icon: UserCircle2 },
]

const clientNavigation = [
  { label: 'Overview', path: '/client-dashboard', icon: LayoutDashboard },
  { label: 'Sites & Buildings', path: '/client-locations', icon: Building2 },
  { label: 'Trap Locations', path: '/floor-maps', icon: Map },
  { label: 'Service Activities', path: '/client-services', icon: ClipboardCheck },
  { label: 'Service History', path: '/history', icon: ClipboardList },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
]

const statusStyles = {
  green: 'status-green',
  yellow: 'status-yellow',
  red: 'status-red',
  slate: 'status-slate',
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

const getStatusByRbs = (rbsId, inspections) => {
  const history = inspections.filter((inspection) => inspection.rbsId === rbsId)
  if (!history.length) return { label: 'No inspection', tone: 'slate' }

  const latest = [...history].sort(
    (a, b) => new Date(b.inspectionDate) - new Date(a.inspectionDate),
  )[0]

  const dueDate = new Date(latest.nextInspectionDate || latest.inspectionDate)
  const diffDays = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return { label: 'Overdue', tone: 'red' }
  if (diffDays <= 14) return { label: 'Due soon', tone: 'yellow' }
  return { label: 'Up to date', tone: 'green' }
}

const downloadCsv = (rows, fileName) => {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [headers.join(',')]
    .concat(
      rows.map((row) =>
        headers
          .map((header) => {
            const value = row[header] ?? ''
            const escaped = String(value).replace(/"/g, '""')
            return `"${escaped}"`
          })
          .join(','),
      ),
    )
    .join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', fileName)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const StatCard = ({ icon: Icon, label, value, hint }) => (
  <Card className="card h-full">
    <CardContent className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <h3 className="mt-3 text-3xl font-bold text-slate-900">{value}</h3>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Icon size={22} />
        </div>
      </div>
      {hint && <p className="mt-3 text-xs text-slate-500">{hint}</p>}
    </CardContent>
  </Card>
)

const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {actions}
  </div>
)

const StatusBadge = ({ label, tone = 'slate' }) => (
  <span className={statusStyles[tone] || statusStyles.slate}>{label}</span>
)

const AppShell = () => {
  const { appState, currentUser, logout } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  const navItems = currentUser.role === 'admin'
    ? adminNavigation
    : currentUser.role === 'technician'
      ? technicianNavigation
      : clientNavigation

  const homePath = currentUser.role === 'admin'
    ? '/dashboard'
    : currentUser.role === 'technician'
      ? '/new-inspection'
      : '/client-dashboard'
  const breadcrumbItems = [{ label: 'Home', path: homePath }]
  const activeNav = navItems.find((item) => location.pathname === item.path)

  if (activeNav) {
    breadcrumbItems.push({ label: activeNav.label, path: activeNav.path })
  } else if (location.pathname.startsWith('/buildings/')) {
    const buildingId = location.pathname.split('/')[2]
    const building = appState.buildings.find((item) => item.id === buildingId)
    breadcrumbItems.push({ label: 'Buildings', path: '/buildings' })
    breadcrumbItems.push({ label: building?.name || 'Building details', path: location.pathname })
  } else if (location.pathname.startsWith('/rbs/')) {
    const rbsId = location.pathname.split('/')[2]
    const rbs = appState.rbsBoxes.find((item) => item.id === rbsId)
    breadcrumbItems.push({ label: 'RBS stations', path: '/floors' })
    breadcrumbItems.push({ label: rbs?.rbsCode || 'RBS details', path: location.pathname })
  } else {
    breadcrumbItems.push({ label: 'Page', path: location.pathname })
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 text-slate-100 shadow-2xl transition-transform duration-200 lg:static lg:z-auto lg:block lg:w-72 lg:shadow-none ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 p-5 lg:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ShieldCheck size={22} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">RBS</p>
                <h2 className="text-lg font-semibold">Halasco</h2>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close menu"
              className="rounded-md p-2 text-slate-200 transition hover:bg-slate-800 hover:text-white lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav className="space-y-2 p-4">
            {navItems.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-soft'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={handleLogout}
              className="mt-6 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <LogOut size={18} />
              Logout
            </button>
          </nav>
        </aside>

        <div className="flex-1">
          <AppBar position="static" color="transparent" elevation={0} sx={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
            <div className="flex items-center justify-between px-4 py-3 sm:px-5 md:px-8 md:py-4">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  aria-label="Open menu"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 lg:hidden"
                  onClick={() => setSidebarOpen(true)}
                >
                  <Menu size={20} />
                </button>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <BellRing size={18} />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Operations</p>
                  <h3 className="text-base font-semibold text-slate-800">Maintenance overview</h3>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden text-right md:block">
                  <p className="text-sm font-semibold text-slate-800">{currentUser.fullName}</p>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{currentUser.role}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                  <UserCircle2 size={20} />
                </div>
              </div>
            </div>
          </AppBar>

          <div className="border-b border-slate-200 bg-white px-5 py-3 md:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
              {breadcrumbItems.map((item, index) => (
                <div key={`${item.path}-${index}`} className="flex items-center gap-2">
                  {index > 0 && <span className="text-slate-300">/</span>}
                  {index === breadcrumbItems.length - 1 ? (
                    <span className="font-semibold text-slate-800">{item.label}</span>
                  ) : (
                    <Link to={item.path} className="text-slate-500 hover:text-blue-600">{item.label}</Link>
                  )}
                </div>
              ))}
            </nav>
          </div>

          <main className="p-5 md:p-8">
            <Routes>
              <Route path="/" element={<Navigate to={homePath} replace />} />
              <Route
                path="/dashboard"
                element={currentUser.role === 'admin' ? <DashboardPage /> : <Navigate to={homePath} replace />}
              />
              <Route path="/client-dashboard" element={currentUser.role !== 'technician' ? <ClientDashboardPage /> : <Navigate to="/new-inspection" replace />} />
              <Route path="/client-locations" element={currentUser.role !== 'technician' ? <ClientLocationsPage /> : <Navigate to="/new-inspection" replace />} />
              <Route path="/client-services" element={currentUser.role !== 'technician' ? <ClientServicesPage /> : <Navigate to="/new-inspection" replace />} />
              <Route path="/clients" element={currentUser.role === 'admin' ? <ClientsPage /> : <Navigate to={homePath} replace />} />
              <Route path="/traps" element={currentUser.role === 'admin' ? <TrapsPage /> : <Navigate to={homePath} replace />} />
              <Route path="/qr-management" element={currentUser.role === 'admin' ? <QrManagementPage /> : <Navigate to={homePath} replace />} />
              <Route path="/floor-maps" element={<FloorMapsPage />} />
              <Route path="/tasks" element={currentUser.role === 'admin' ? <TasksPage /> : <Navigate to={homePath} replace />} />
              <Route path="/records" element={<RecordsPage />} />
              <Route path="/history" element={<TreatmentHistoryPage />} />
              <Route path="/technicians" element={<TechniciansPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/new-inspection" element={<NewInspectionPage />} />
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

function LoginPage() {
  const { login } = useApp()
  const navigate = useNavigate()
  const [credentials, setCredentials] = useState({ email: 'admin@halasco.com', password: 'admin123' })
  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target
    setCredentials((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const result = login(credentials.email, credentials.password)

    if (!result.success) {
      setError(result.message)
      return
    }

    const destination = result.role === 'admin'
      ? '/dashboard'
      : result.role === 'technician'
        ? '/new-inspection'
        : '/client-dashboard'
    navigate(destination)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-soft">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">RBS</p>
            <h1 className="text-2xl font-bold text-slate-900">Halasco</h1>
          </div>
        </div>

        <h2 className="mb-6 text-xl font-semibold text-slate-900">Sign in to continue</h2>

        {error && (
          <Alert severity="error" className="mb-4">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField
            fullWidth
            label="Email"
            name="email"
            type="email"
            value={credentials.email}
            onChange={handleChange}
            className="mui-input"
          />
          <TextField
            fullWidth
            label="Password"
            name="password"
            type="password"
            value={credentials.password}
            onChange={handleChange}
            className="mui-input"
          />

          <div className="flex gap-2">
            <Button
              variant="outlined"
              size="small"
              onClick={() => setCredentials({ email: 'admin@halasco.com', password: 'admin123' })}
              className="w-full"
            >
              Admin Demo
            </Button>
            <Button
              variant="outlined"
              size="small"
              onClick={() => setCredentials({ email: 'muhammad.imran@halasco.com', password: 'tech123' })}
              className="w-full"
            >
              Tech Demo
            </Button>
          </div>

          <Button type="submit" variant="contained" fullWidth size="large" sx={{ backgroundColor: '#2563eb', borderRadius: 2, py: 1.5 }}>
            Sign in
          </Button>
        </form>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          <p className="font-medium">Demo credentials</p>
          <p className="mt-1">Admin: admin@halasco.com / admin123</p>
          <p>Technician: muhammad.imran@halasco.com / tech123</p>
        </div>
      </div>
    </div>
  )
}

function DashboardPage() {
  const { appState, currentUser } = useApp()

  const stats = useMemo(() => {
    const inspectionCount = appState.inspections.length
    const completed = appState.inspections.filter((item) => item.treatmentStatus === 'Completed').length
    const pending = appState.inspections.filter((item) => item.treatmentStatus === 'Pending').length
    const totalTechnicians = appState.users.filter((user) => user.role === 'technician').length

    const overdue = appState.inspections.filter((inspection) => {
      const dueDate = new Date(inspection.nextInspectionDate || inspection.inspectionDate)
      return dueDate < new Date() && inspection.treatmentStatus !== 'Completed'
    }).length

    const monthlyData = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(Date.now())
      monthDate.setMonth(monthDate.getMonth() - (5 - index))
      const monthName = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(monthDate)
      const count = appState.inspections.filter((inspection) => {
        const date = new Date(inspection.inspectionDate)
        return date.getMonth() === monthDate.getMonth() && date.getFullYear() === monthDate.getFullYear()
      }).length
      return { month: monthName, inspections: count }
    })

    const treatmentByBuilding = appState.buildings.map((building) => ({
      name: building.name,
      value: appState.inspections.filter((inspection) => inspection.buildingId === building.id).length,
    }))

    const statusDistribution = [
      { name: 'Up to date', value: appState.inspections.filter((inspection) => inspection.nextInspectionDate && new Date(inspection.nextInspectionDate) > new Date()).length },
      { name: 'Due soon', value: appState.inspections.filter((inspection) => {
        const dueDate = new Date(inspection.nextInspectionDate || inspection.inspectionDate)
        const diff = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        return diff <= 14 && diff > 0
      }).length },
      { name: 'Overdue', value: overdue },
    ]

    const techData = appState.users
      .filter((user) => user.role === 'technician')
      .map((user) => ({
        name: user.fullName,
        inspections: appState.inspections.filter((inspection) => inspection.technicianId === user.id).length,
      }))

    return {
      totalBuildings: appState.buildings.length,
      totalFloors: appState.floors.length,
      totalRbs: appState.rbsBoxes.length,
      totalInspections: inspectionCount,
      completed,
      pending,
      overdue,
      totalTechnicians,
      monthlyData,
      treatmentByBuilding,
      statusDistribution,
      techData,
    }
  }, [appState])

  const alerts = [
    { id: 'overdue', label: 'Overdue RBS inspections', value: stats.overdue, tone: 'red', icon: AlertTriangle },
    { id: 'pending', label: 'Pending treatments', value: stats.pending, tone: 'yellow', icon: Clock3 },
    { id: 'not-inspected', label: 'Boxes without inspection data', value: Math.max(appState.rbsBoxes.length - appState.inspections.length, 0), tone: 'slate', icon: FileText },
    { id: 'damaged', label: 'Damaged/expired bait', value: appState.inspections.filter((item) => ['Damaged', 'Expired'].includes(item.baitCondition)).length, tone: 'red', icon: CheckCircle2 },
  ]

  const chartColors = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#0f172a']

  return (
    <div>
      <PageHeader
        title={currentUser.role === 'admin' ? 'Management dashboard' : 'Technician dashboard'}
        subtitle="Track inspections, treatment activity, and operational risk across each building."
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Building2} label="Total buildings" value={stats.totalBuildings} hint="Live active sites" />
        <StatCard icon={MapPinned} label="Total floors" value={stats.totalFloors} hint="Across all buildings" />
        <StatCard icon={ShieldCheck} label="Total RBS boxes" value={stats.totalRbs} hint="Active stations" />
        <StatCard icon={ClipboardList} label="Total inspections" value={stats.totalInspections} hint="All recorded visits" />
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Completed treatments" value={stats.completed} hint="Closed and resolved" />
        <StatCard icon={Clock3} label="Pending treatments" value={stats.pending} hint="Needs follow-up" />
        <StatCard icon={AlertTriangle} label="Overdue inspections" value={stats.overdue} hint="Past due" />
        <StatCard icon={Users} label="Total technicians" value={stats.totalTechnicians} hint="Active agents" />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-4">
        {alerts.map(({ id, label, value, tone, icon: Icon }) => (
          <div key={id} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{label}</p>
              <Icon size={18} className={tone === 'red' ? 'text-red-500' : tone === 'yellow' ? 'text-amber-500' : 'text-slate-500'} />
            </div>
            <p className="mt-4 text-3xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Inspections by month</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={stats.monthlyData}>
                  <defs>
                    <linearGradient id="colorInspections" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="inspections" stroke="#2563eb" fill="url(#colorInspections)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Treatments by building</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={stats.treatmentByBuilding}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">RBS status distribution</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={stats.statusDistribution} dataKey="value" nameKey="name" outerRadius={80} label>
                    {stats.statusDistribution.map((entry, index) => (
                      <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Technician activity</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={stats.techData} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={90} />
                  <Tooltip />
                  <Bar dataKey="inspections" fill="#14b8a6" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function BuildingsPage() {
  const { appState, setAppState } = useApp()
  const [form, setForm] = useState({ name: '', buildingCode: '', address: '', totalFloors: 8 })

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const newBuilding = {
      id: `building-${Date.now()}`,
      name: form.name,
      buildingCode: form.buildingCode,
      address: form.address,
      totalFloors: Number(form.totalFloors),
      status: 'active',
      createdAt: new Date().toISOString(),
    }

    const generatedFloors = Array.from({ length: Number(form.totalFloors) }, (_, index) => ({
      id: `floor-${Date.now()}-${index + 1}`,
      buildingId: newBuilding.id,
      floorNumber: index + 1,
      floorName: `Floor ${index + 1}`,
    }))

    setAppState((prev) => ({
      ...prev,
      buildings: [...prev.buildings, newBuilding],
      floors: [...prev.floors, ...generatedFloors],
    }))

    setForm({ name: '', buildingCode: '', address: '', totalFloors: 8 })
  }

  return (
    <div>
      <PageHeader
        title="Buildings"
        subtitle="Create and manage active sites, floors, and RBS coverage."
      />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          {appState.buildings.map((building) => {
            const floors = appState.floors.filter((floor) => floor.buildingId === building.id)
            const rbsCount = appState.rbsBoxes.filter((rbs) => rbs.buildingId === building.id).length

            return (
              <Card key={building.id} className="card">
                <CardContent className="p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <Building2 className="text-blue-600" size={22} />
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">{building.name}</h3>
                          <p className="text-sm text-slate-500">{building.buildingCode}</p>
                        </div>
                      </div>
                      <p className="mt-3 max-w-lg text-sm text-slate-600">{building.address}</p>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/buildings/${building.id}`}>
                        <Button variant="contained" size="small">Open overview</Button>
                      </Link>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 md:grid-cols-3">
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Floors</p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">{floors.length}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">RBS boxes</p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">{rbsCount}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Status</p>
                      <p className="mt-2 text-sm font-semibold text-emerald-700">{building.status}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Card className="card h-fit">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Add a building</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField fullWidth label="Building name" name="name" value={form.name} onChange={handleChange} />
              <TextField fullWidth label="Building code" name="buildingCode" value={form.buildingCode} onChange={handleChange} />
              <TextField fullWidth label="Address" name="address" value={form.address} onChange={handleChange} />
              <TextField
                fullWidth
                label="Total floors"
                name="totalFloors"
                type="number"
                value={form.totalFloors}
                onChange={handleChange}
              />
              <Button type="submit" variant="contained" fullWidth>
                Save building
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function BuildingDetailPage() {
  const { buildingId } = useParams()
  const { appState } = useApp()
  const building = appState.buildings.find((item) => item.id === buildingId)

  if (!building) {
    return <Navigate to="/buildings" replace />
  }

  const floors = appState.floors.filter((floor) => floor.buildingId === buildingId)

  return (
    <div>
      <PageHeader
        title={building.name}
        subtitle={`${building.address} • ${building.buildingCode}`}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {floors.map((floor) => {
          const floorRbs = appState.rbsBoxes.filter((rbs) => rbs.floorId === floor.id)
          return (
            <Card key={floor.id} className="card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-700">{floor.floorName}</p>
                  <StatusBadge label={`${floorRbs.length} boxes`} tone="slate" />
                </div>
                <div className="mt-4 space-y-2">
                  {floorRbs.map((rbs) => {
                    const status = getStatusByRbs(rbs.id, appState.inspections)
                    return (
                      <Link key={rbs.id} to={`/rbs/${rbs.id}`} className="block rounded-xl border border-slate-200 bg-slate-50 p-2 transition hover:border-blue-200 hover:bg-blue-50">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium text-slate-800">{rbs.rbsCode}</span>
                          <StatusBadge label={status.label} tone={status.tone} />
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function FloorOverviewPage() {
  const { appState } = useApp()
  const [buildingId, setBuildingId] = useState(appState.buildings[0]?.id || '')
  const [selectedFloorId, setSelectedFloorId] = useState('')

  const selectedBuilding = appState.buildings.find((building) => building.id === buildingId)
  const floors = appState.floors.filter((floor) => floor.buildingId === buildingId)
  const selectedFloor = floors.find((floor) => floor.id === selectedFloorId)
  const selectedFloorRbs = appState.rbsBoxes.filter((rbs) => rbs.floorId === selectedFloorId)

  return (
    <div>
      <PageHeader
        title="Floors & RBS Boxes"
        subtitle="View all floors and RBS stations. RBS installation is managed by technicians."
      />

      <Card className="card mb-6">
        <CardContent className="p-5">
          <label className="block max-w-md text-sm font-medium text-slate-700">
            <span className="mb-2 block">Building</span>
            <select
              className="input-base"
              value={buildingId}
              onChange={(event) => {
                setBuildingId(event.target.value)
                setSelectedFloorId('')
              }}
            >
              {appState.buildings.map((building) => (
                <option key={building.id} value={building.id}>{building.name}</option>
              ))}
            </select>
          </label>
        </CardContent>
      </Card>

      <Card className="card mb-6">
        <CardContent className="p-0">
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow className="bg-slate-50">
                  <TableCell>Floor</TableCell>
                  <TableCell>RBS stations</TableCell>
                  <TableCell>Inspections</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {floors.map((floor) => {
                  const floorRbs = appState.rbsBoxes.filter((rbs) => rbs.floorId === floor.id)
                  const floorInspections = appState.inspections.filter((inspection) => inspection.floorId === floor.id)
                  const overdue = floorRbs.filter((rbs) => getStatusByRbs(rbs.id, appState.inspections).tone === 'red').length
                  const isSelected = selectedFloorId === floor.id

                  return (
                    <TableRow
                      key={floor.id}
                      hover
                      selected={isSelected}
                      onClick={() => setSelectedFloorId(isSelected ? '' : floor.id)}
                      sx={{ cursor: 'pointer' }}
                    >
                      <TableCell><p className="font-semibold text-slate-900">{floor.floorName}</p></TableCell>
                      <TableCell>{floorRbs.length}</TableCell>
                      <TableCell>{floorInspections.length}</TableCell>
                      <TableCell>
                        {overdue > 0 ? <StatusBadge label={`${overdue} overdue`} tone="red" /> : floorRbs.length === 0 ? <StatusBadge label="No RBS" tone="slate" /> : <StatusBadge label="Monitoring" tone="green" />}
                      </TableCell>
                      <TableCell align="right">
                        <Button variant="text" size="small">{isSelected ? 'Close' : 'View RBS'}</Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {selectedFloor && (
        <Card className="card">
          <CardContent className="p-5">
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-slate-900">{selectedFloor.floorName} RBS stations</h3>
              <p className="text-sm text-slate-500">{selectedBuilding?.name} • {selectedFloorRbs.length} stations installed</p>
            </div>

            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow className="bg-slate-50">
                    <TableCell>RBS ID</TableCell>
                    <TableCell>Installation date</TableCell>
                    <TableCell>Latest inspection</TableCell>
                    <TableCell>Current status</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedFloorRbs.map((rbs) => {
                    const stationStatus = getStatusByRbs(rbs.id, appState.inspections)
                    const latest = [...appState.inspections]
                      .filter((inspection) => inspection.rbsId === rbs.id)
                      .sort((a, b) => new Date(b.inspectionDate) - new Date(a.inspectionDate))[0]

                    return (
                      <TableRow key={rbs.id} hover>
                        <TableCell><Link to={`/rbs/${rbs.id}`} className="font-semibold text-blue-600">{rbs.rbsCode}</Link></TableCell>
                        <TableCell>{formatDate(rbs.installationDate)}</TableCell>
                        <TableCell>{latest ? formatDate(latest.inspectionDate) : 'Not inspected'}</TableCell>
                        <TableCell><StatusBadge label={stationStatus.label} tone={stationStatus.tone} /></TableCell>
                        <TableCell align="right"><Link to={`/rbs/${rbs.id}`}><Button variant="outlined" size="small">View</Button></Link></TableCell>
                      </TableRow>
                    )
                  })}
                  {selectedFloorRbs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center" className="py-10 text-slate-500">No RBS stations installed on this floor.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function RecordsPage() {
  const { appState } = useApp()
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [rbsFilter, setRbsFilter] = useState('all')
  const [technicianFilter, setTechnicianFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const rowsPerPage = 6

  const filteredRecords = useMemo(() => {
    return appState.inspections.filter((inspection) => {
      const building = appState.buildings.find((item) => item.id === inspection.buildingId)
      const matchesBuilding = buildingFilter === 'all' || building?.id === buildingFilter
      const matchesRbs = rbsFilter === 'all' || inspection.rbsId === rbsFilter
      const matchesTechnician = technicianFilter === 'all' || inspection.technicianId === technicianFilter
      const matchesStatus = statusFilter === 'all' || inspection.treatmentStatus === statusFilter
      const matchesDateFrom = !dateFrom || inspection.inspectionDate >= dateFrom
      const matchesDateTo = !dateTo || inspection.inspectionDate <= dateTo

      return matchesBuilding && matchesRbs && matchesTechnician && matchesStatus && matchesDateFrom && matchesDateTo
    })
  }, [appState, buildingFilter, rbsFilter, technicianFilter, statusFilter, dateFrom, dateTo])

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / rowsPerPage))
  const visibleRows = filteredRecords.slice((page - 1) * rowsPerPage, page * rowsPerPage)

  const exportRecords = () => {
    const exportRows = filteredRecords.map((inspection) => ({
      Building: appState.buildings.find((item) => item.id === inspection.buildingId)?.name || '',
      Floor: appState.floors.find((item) => item.id === inspection.floorId)?.floorName || '',
      RBSID: appState.rbsBoxes.find((item) => item.id === inspection.rbsId)?.rbsCode || inspection.rbsId,
      Technician: inspection.technicianName,
      InspectionDate: inspection.inspectionDate,
      PoisonType: inspection.poisonType,
      Treatment: inspection.treatmentStatus,
      Cleaning: inspection.cleaningStatus,
      BaitCondition: inspection.baitCondition,
      NextInspection: inspection.nextInspectionDate,
      Status: inspection.status,
    }))

    downloadCsv(exportRows, 'inspection-records.csv')
  }

  return (
    <div>
      <PageHeader
        title="RBS Inspection Records"
        subtitle="Search, filter, and export all inspections across the fleet."
        actions={
          <div className="flex gap-2">
            <Button variant="outlined" startIcon={<Download size={16} />} onClick={exportRecords}>Export CSV</Button>
            <Button variant="contained">Export Excel</Button>
          </div>
        }
      />

      <Card className="card mb-6">
        <CardContent className="p-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">Building</span>
              <select className="input-base" value={buildingFilter} onChange={(event) => setBuildingFilter(event.target.value)}>
                <option value="all">All buildings</option>
                {appState.buildings.map((building) => (
                  <option key={building.id} value={building.id}>{building.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">RBS ID</span>
              <select className="input-base" value={rbsFilter} onChange={(event) => setRbsFilter(event.target.value)}>
                <option value="all">All RBS</option>
                {appState.rbsBoxes.map((rbs) => (
                  <option key={rbs.id} value={rbs.id}>{rbs.rbsCode}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">Technician</span>
              <select className="input-base" value={technicianFilter} onChange={(event) => setTechnicianFilter(event.target.value)}>
                <option value="all">All technicians</option>
                {appState.users.filter((user) => user.role === 'technician').map((user) => (
                  <option key={user.id} value={user.id}>{user.fullName}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">Treatment status</span>
              <select className="input-base" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="all">All statuses</option>
                {['Completed', 'Pending', 'Not Required'].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">From date</span>
              <input className="input-base" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">To date</span>
              <input className="input-base" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
            </label>
          </div>
        </CardContent>
      </Card>

      <TableContainer component={Paper} className="card">
        <Table>
          <TableHead>
            <TableRow className="bg-slate-50">
              <TableCell>Building</TableCell>
              <TableCell>Floor</TableCell>
              <TableCell>RBS ID</TableCell>
              <TableCell>Technician</TableCell>
              <TableCell>Inspection date</TableCell>
              <TableCell>Poison type</TableCell>
              <TableCell>Treatment</TableCell>
              <TableCell>Cleaning</TableCell>
              <TableCell>Next inspection</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleRows.map((inspection) => {
              const building = appState.buildings.find((item) => item.id === inspection.buildingId)
              const floor = appState.floors.find((item) => item.id === inspection.floorId)
              const rbs = appState.rbsBoxes.find((item) => item.id === inspection.rbsId)
              return (
                <TableRow key={inspection.id} hover>
                  <TableCell>{building?.name || '—'}</TableCell>
                  <TableCell>{floor?.floorName || '—'}</TableCell>
                  <TableCell>{rbs?.rbsCode || inspection.rbsId}</TableCell>
                  <TableCell>{inspection.technicianName}</TableCell>
                  <TableCell>{formatDate(inspection.inspectionDate)}</TableCell>
                  <TableCell>{inspection.poisonType}</TableCell>
                  <TableCell>{inspection.treatmentStatus}</TableCell>
                  <TableCell>{inspection.cleaningStatus}</TableCell>
                  <TableCell>{formatDate(inspection.nextInspectionDate)}</TableCell>
                  <TableCell>
                    <StatusBadge label={inspection.status || 'Submitted'} tone={inspection.status === 'Draft' ? 'yellow' : 'green'} />
                  </TableCell>
                  <TableCell>
                    <Link to={`/rbs/${inspection.rbsId}`} className="text-blue-600 hover:text-blue-700">
                      View
                    </Link>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
        <div className="flex gap-2">
          <Button variant="outlined" disabled={page === 1} onClick={() => setPage((prev) => Math.max(prev - 1, 1))}>
            Previous
          </Button>
          <Button variant="outlined" disabled={page >= totalPages} onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}

function TreatmentHistoryPage() {
  const { appState } = useApp()
  const rows = [...appState.inspections].sort((a, b) => new Date(b.inspectionDate) - new Date(a.inspectionDate))

  return (
    <div>
      <PageHeader title="Treatment history" subtitle="Complete inspection timeline for all active RBS stations." />
      <TableContainer component={Paper} className="card">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Building</TableCell>
              <TableCell>RBS</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Technician</TableCell>
              <TableCell>Poison</TableCell>
              <TableCell>Treatment</TableCell>
              <TableCell>Cleaning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((inspection) => {
              const building = appState.buildings.find((item) => item.id === inspection.buildingId)
              const rbs = appState.rbsBoxes.find((item) => item.id === inspection.rbsId)
              return (
                <TableRow key={inspection.id}>
                  <TableCell>{building?.name}</TableCell>
                  <TableCell>{rbs?.rbsCode}</TableCell>
                  <TableCell>{formatDate(inspection.inspectionDate)}</TableCell>
                  <TableCell>{inspection.technicianName}</TableCell>
                  <TableCell>{inspection.poisonType}</TableCell>
                  <TableCell>{inspection.treatmentStatus}</TableCell>
                  <TableCell>{inspection.cleaningStatus}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  )
}

function TechniciansPage() {
  const { appState, addTechnician } = useApp()
  const [form, setForm] = useState({ fullName: '', email: '', password: 'tech123', assignedBuildings: 'building-a' })
  const [message, setMessage] = useState('')

  const staff = appState.users.filter((user) => user.role === 'technician')

  const handleSubmit = (event) => {
    event.preventDefault()
    const result = addTechnician({ ...form, assignedBuildings: [form.assignedBuildings] })
    setMessage(result.message)
    if (result.success) {
      setForm({ fullName: '', email: '', password: 'tech123', assignedBuildings: 'building-a' })
    }
  }

  return (
    <div>
      <PageHeader title="Technician management" subtitle="Create, assign, and monitor technician productivity." />

      <div className="mb-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          {staff.map((person) => {
            const count = appState.inspections.filter((item) => item.technicianId === person.id).length
            return (
              <Card key={person.id} className="card">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{person.fullName}</h3>
                      <p className="text-sm text-slate-500">{person.email}</p>
                    </div>
                    <StatusBadge label={person.accountStatus === 'active' ? 'Active' : 'Inactive'} tone={person.accountStatus === 'active' ? 'green' : 'slate'} />
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Building access</p>
                      <p className="mt-2 text-lg font-bold text-slate-900">{person.assignedBuildings.length}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Inspections</p>
                      <p className="mt-2 text-lg font-bold text-slate-900">{count}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Role</p>
                      <p className="mt-2 text-lg font-bold text-slate-900">Technician</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Card className="card h-fit">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Create technician</h3>
            {message && <Alert severity={message.includes('created') ? 'success' : 'info'} className="mb-4">{message}</Alert>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField fullWidth label="Full name" value={form.fullName} onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))} />
              <TextField fullWidth label="Email" type="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} />
              <TextField fullWidth label="Password" type="password" value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} />
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Assigned building</span>
                <select className="input-base" value={form.assignedBuildings} onChange={(event) => setForm((prev) => ({ ...prev, assignedBuildings: event.target.value }))}>
                  {appState.buildings.map((building) => (
                    <option key={building.id} value={building.id}>{building.name}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" variant="contained" fullWidth>
                Save technician
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ReportsPage() {
  const { appState } = useApp()

  const alerts = useMemo(() => {
    const dueSoon = []
    const pendingTreatments = []
    const noInspection = []

    appState.rbsBoxes.forEach((rbs) => {
      const latest = [...appState.inspections.filter((inspection) => inspection.rbsId === rbs.id)].sort(
        (a, b) => new Date(b.inspectionDate) - new Date(a.inspectionDate),
      )[0]

      if (!latest) {
        noInspection.push({ id: rbs.id, title: `${rbs.rbsCode} • ${rbs.floorId}` })
      }

      if (latest) {
        const dueDate = new Date(latest.nextInspectionDate || latest.inspectionDate)
        const diffDays = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        if (diffDays <= 14 && diffDays > 0) {
          dueSoon.push({ id: rbs.id, title: `${rbs.rbsCode} due soon` })
        }
      }
    })

    appState.inspections.forEach((inspection) => {
      if (inspection.treatmentStatus === 'Pending') {
        pendingTreatments.push({ id: inspection.id, title: `${inspection.rbsId} pending treatment` })
      }
    })

    return {
      dueSoon,
      pendingTreatments,
      noInspection,
    }
  }, [appState])

  return (
    <div>
      <PageHeader title="Reports & alerts" subtitle="Operational signals for overdue, upcoming, and non-compliant stations." />
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="card">
          <CardContent className="p-5">
            <h3 className="text-lg font-semibold text-slate-900">Upcoming inspections</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {alerts.dueSoon.length ? alerts.dueSoon.map((item) => <li key={item.id}>{item.title}</li>) : <li>No upcoming due items.</li>}
            </ul>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="p-5">
            <h3 className="text-lg font-semibold text-slate-900">Pending treatments</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {alerts.pendingTreatments.length ? alerts.pendingTreatments.map((item) => <li key={item.id}>{item.title}</li>) : <li>No pending treatment cases.</li>}
            </ul>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="p-5">
            <h3 className="text-lg font-semibold text-slate-900">No inspection recorded</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {alerts.noInspection.length ? alerts.noInspection.map((item) => <li key={item.id}>{item.title}</li>) : <li>Every station has inspection history.</li>}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function SettingsPage() {
  const { resetDemoData } = useApp()

  return (
    <div>
      <PageHeader title="Settings" subtitle="System preferences and reset controls." />
      <Card className="card">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Reset demo data</h3>
              <p className="text-sm text-slate-500">Restore the default building, technician, and inspection dataset.</p>
            </div>
            <Button variant="contained" color="warning" startIcon={<RefreshCcw size={16} />} onClick={resetDemoData}>
              Reset data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function NewInspectionPage() {
  const { appState, currentUser, addInspection } = useApp()
  const [snackbar, setSnackbar] = useState({ open: false, message: '' })
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      buildingId: '',
      floorId: '',
      rbsId: '',
      inspectionDate: new Date().toISOString().slice(0, 10),
      inspectionTime: '08:30',
      poisonType: 'Rodenticide A',
      poisonBrand: '',
      treatmentStatus: 'Completed',
      cleaningStatus: 'Cleaned',
      baitCondition: 'Good',
      rodentActivity: 'No',
      observations: '',
      nextInspectionDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      beforePhoto: '',
      afterPhoto: '',
    },
  })

  const selectedBuildingId = watch('buildingId')
  const selectedFloorId = watch('floorId')

  const buildings = appState.buildings || []
  const availableFloors = appState.floors.filter((floor) => floor.buildingId === selectedBuildingId)
  const availableRbs = appState.rbsBoxes.filter((rbs) => rbs.buildingId === selectedBuildingId && rbs.floorId === selectedFloorId)

  const handleBuildingChange = (event) => {
    const nextBuildingId = event.target.value
    setValue('buildingId', nextBuildingId)
    setValue('floorId', '')
    setValue('rbsId', '')
  }

  const handleFloorChange = (event) => {
    const nextFloorId = event.target.value
    setValue('floorId', nextFloorId)
    setValue('rbsId', '')
  }

  const handleFileUpload = (field, event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => setValue(field, reader.result)
    reader.readAsDataURL(file)
  }

  const onSubmit = (values, event) => {
    const action = event.nativeEvent.submitter?.name || 'submit'

    if (!values.buildingId) {
      setSnackbar({ open: true, message: 'Building is required.' })
      return
    }

    if (!values.floorId) {
      setSnackbar({ open: true, message: 'Floor is required.' })
      return
    }

    if (!values.rbsId) {
      setSnackbar({ open: true, message: 'RBS box is required.' })
      return
    }

    if (!values.inspectionDate) {
      setSnackbar({ open: true, message: 'Inspection date is required.' })
      return
    }

    if (['Completed', 'Pending'].includes(values.treatmentStatus) && !values.poisonType) {
      setSnackbar({ open: true, message: 'Poison type is required when treatment is performed.' })
      return
    }

    if (!values.cleaningStatus) {
      setSnackbar({ open: true, message: 'Cleaning status is required.' })
      return
    }

    const inspection = {
      buildingId: values.buildingId,
      floorId: values.floorId,
      rbsId: values.rbsId,
      technicianId: currentUser.id,
      technicianName: currentUser.fullName,
      inspectionDate: values.inspectionDate,
      inspectionTime: values.inspectionTime,
      poisonType: values.poisonType,
      poisonBrand: values.poisonBrand || '',
      treatmentStatus: values.treatmentStatus,
      cleaningStatus: values.cleaningStatus,
      baitCondition: values.baitCondition,
      rodentActivity: values.rodentActivity,
      observations: values.observations,
      nextInspectionDate: values.nextInspectionDate,
      beforePhoto: values.beforePhoto || '',
      afterPhoto: values.afterPhoto || '',
      status: action === 'draft' ? 'Draft' : 'Submitted',
    }

    addInspection(inspection)
    setSnackbar({ open: true, message: action === 'draft' ? 'Draft saved successfully.' : 'Inspection submitted successfully.' })
    reset()
  }

  return (
    <div>
      <PageHeader title="New inspection" subtitle="Record inspection, cleaning, and treatment status for a selected RBS station." />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Location</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Building name</span>
                <select
                  className="input-base"
                  {...register('buildingId', { required: 'Building is required.' })}
                  onChange={handleBuildingChange}
                  value={selectedBuildingId || ''}
                >
                  <option value="">Select building</option>
                  {buildings.map((building) => (
                    <option key={building.id} value={building.id}>{building.name}</option>
                  ))}
                </select>
                {errors.buildingId && <span className="mt-1 block text-xs text-red-600">{errors.buildingId.message}</span>}
              </label>

              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Floor number</span>
                <select
                  className="input-base"
                  {...register('floorId', { required: 'Floor is required.' })}
                  onChange={handleFloorChange}
                  value={selectedFloorId || ''}
                >
                  <option value="">Select floor</option>
                  {availableFloors.map((floor) => (
                    <option key={floor.id} value={floor.id}>{floor.floorName}</option>
                  ))}
                </select>
                {errors.floorId && <span className="mt-1 block text-xs text-red-600">{errors.floorId.message}</span>}
              </label>

              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">RBS box ID</span>
                <select
                  className="input-base"
                  {...register('rbsId', { required: 'RBS box is required.' })}
                  onChange={(event) => setValue('rbsId', event.target.value)}
                  value={watch('rbsId') || ''}
                >
                  <option value="">Select RBS</option>
                  {availableRbs.map((rbs) => (
                    <option key={rbs.id} value={rbs.id}>{rbs.rbsCode}</option>
                  ))}
                </select>
                {errors.rbsId && <span className="mt-1 block text-xs text-red-600">{errors.rbsId.message}</span>}
              </label>
            </div>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Inspection details</h3>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <TextField label="Technician name" value={currentUser.fullName} InputProps={{ readOnly: true }} />
              <TextField label="Inspection date" type="date" {...register('inspectionDate', { required: 'Inspection date is required.' })} InputLabelProps={{ shrink: true }} error={Boolean(errors.inspectionDate)} helperText={errors.inspectionDate?.message} />
              <TextField label="Inspection time" type="time" {...register('inspectionTime')} InputLabelProps={{ shrink: true }} />
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Poison type</span>
                <select className="input-base" {...register('poisonType')}>
                  <option value="">Select poison type</option>
                  <option value="Rodenticide A">Rodenticide A</option>
                  <option value="Rodenticide B">Rodenticide B</option>
                  <option value="Rodenticide C">Rodenticide C</option>
                  <option value="Not Required">Not Required</option>
                </select>
              </label>
              <TextField label="Poison / bait brand" {...register('poisonBrand')} />
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Treatment status</span>
                <select className="input-base" {...register('treatmentStatus')}>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Not Required">Not Required</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Cleaning status</span>
                <select className="input-base" {...register('cleaningStatus', { required: 'Cleaning status is required.' })}>
                  <option value="">Select status</option>
                  <option value="Cleaned">Cleaned</option>
                  <option value="Not Cleaned">Not Cleaned</option>
                </select>
                {errors.cleaningStatus && <span className="mt-1 block text-xs text-red-600">{errors.cleaningStatus.message}</span>}
              </label>
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Bait condition</span>
                <select className="input-base" {...register('baitCondition')}>
                  <option value="Good">Good</option>
                  <option value="Consumed">Consumed</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Expired">Expired</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Rodent activity</span>
              <TextField label="Next inspection date" type="date" {...register('nextInspectionDate')} InputLabelProps={{ shrink: true }} />
            </div>
            <div className="mt-4">
              <TextField fullWidth label="Observations / comments" multiline minRows={4} {...register('observations')} />
            </div>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Attachments</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">Before-treatment photo</label>
                <input type="file" accept="image/*" onChange={(event) => handleFileUpload('beforePhoto', event)} className="block w-full text-sm text-slate-600" />
              </div>
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">After-treatment photo</label>
                <input type="file" accept="image/*" onChange={(event) => handleFileUpload('afterPhoto', event)} className="block w-full text-sm text-slate-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" name="draft" variant="outlined" size="large">Save as Draft</Button>
          <Button type="submit" name="submit" variant="contained" size="large">Submit Inspection</Button>
        </div      </form>

      <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity="success" onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}>{snackbar.message}</Alert>
      </Snackbar>
    </div>
  )
}

function MyInspectionsPage() {
  const { appState, currentUser } = useApp()
  const rows = appState.inspections.filter((inspection) => inspection.technicianId === currentUser.id)

  return (
    <div>
      <PageHeader title="My inspections" subtitle="Track your submitted and draft inspection records." />

      <TableContainer component={Paper} className="card">
        <Table>
          <TableHead>
            <TableRow className="bg-slate-50">
              <TableCell>Building</TableCell>
              <TableCell>Floor</TableCell>
              <TableCell>RBS ID</TableCell>
              <TableCell>Technician</TableCell>
              <TableCell>Inspection date</TableCell>
              <TableCell>Poison type</TableCell>
              <TableCell>Treatment</TableCell>
              <TableCell>Cleaning</TableCell>
              <TableCell>Next inspection</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((inspection) => {
              const building = appState.buildings.find((item) => item.id === inspection.buildingId)
              const floor = appState.floors.find((item) => item.id === inspection.floorId)
              const rbs = appState.rbsBoxes.find((item) => item.id === inspection.rbsId)
              return (
                <TableRow key={inspection.id} hover>
                  <TableCell>{building?.name || '—'}</TableCell>
                  <TableCell>{floor?.floorName || '—'}</TableCell>
                  <TableCell>{rbs?.rbsCode || inspection.rbsId}</TableCell>
                  <TableCell>{inspection.technicianName}</TableCell>
                  <TableCell>{formatDate(inspection.inspectionDate)}</TableCell>
                  <TableCell>{inspection.poisonType}</TableCell>
                  <TableCell>{inspection.treatmentStatus}</TableCell>
                  <TableCell>{inspection.cleaningStatus}</TableCell>
                  <TableCell>{formatDate(inspection.nextInspectionDate)}</TableCell>
                  <TableCell>
                    <StatusBadge label={inspection.status || 'Submitted'} tone={inspection.status === 'Draft' ? 'yellow' : 'green'} />
                  </TableCell>
                  <TableCell>
                    <Link to={`/rbs/${inspection.rbsId}`} className="text-blue-600 hover:text-blue-700">
                      View
                    </Link>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  )
}

function AssignedBuildingsPage() {
  const { appState, currentUser, addRbs } = useApp()
  const assignedBuildings = appState.buildings.filter((building) => currentUser.assignedBuildings.includes(building.id))
  const [buildingId, setBuildingId] = useState(assignedBuildings[0]?.id || '')
  const [floorId, setFloorId] = useState('')
  const [rbsCode, setRbsCode] = useState('')
  const [installationDate, setInstallationDate] = useState(new Date().toISOString().slice(0, 10))
  const [message, setMessage] = useState('')

  const floors = appState.floors.filter((floor) => floor.buildingId === buildingId)
  const selectedBuilding = assignedBuildings.find((building) => building.id === buildingId)
  const stationCount = appState.rbsBoxes.filter((rbs) => rbs.buildingId === buildingId).length

  const installRbs = (event) => {
    event.preventDefault()

    if (!buildingId || !floorId || !rbsCode.trim()) {
      setMessage('Building, floor, and RBS code are required.')
      return
    }

    const result = addRbs({
      buildingId,
      floorId,
      rbsCode,
      installationDate,
    })

    setMessage(result.message)
    if (result.success) setRbsCode('')
  }

  return (
    <div>
      <PageHeader title="Assigned buildings" subtitle="Install RBS stations only within your assigned buildings." />

      <div className="grid gap-6 xl:grid-cols-[1fr_0.75fr]">
        <div className="space-y-4">
          {assignedBuildings.map((building) => {
            const buildingFloors = appState.floors.filter((floor) => floor.buildingId === building.id)
            const buildingRbs = appState.rbsBoxes.filter((rbs) => rbs.buildingId === building.id)

            return (
              <Card key={building.id} className="card">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Building2 className="text-blue-600" size={22} />
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">{building.name}</h3>
                        <p className="text-sm text-slate-500">{building.buildingCode}</p>
                      </div>
                    </div>
                    <StatusBadge label="Assigned" tone="green" />
                  </div>
                  <p className="mt-4 text-sm text-slate-600">{building.address}</p>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Floors</p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">{buildingFloors.length}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">RBS stations</p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">{buildingRbs.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Card className="card h-fit">
          <CardContent className="p-5">
            <h3 className="mb-1 text-lg font-semibold text-slate-900">Install new RBS</h3>
            <p className="mb-4 text-sm text-slate-500">Create a station within an assigned building and floor.</p>

            {message && <Alert severity="info" className="mb-4" onClose={() => setMessage('')}>{message}</Alert>}

            <form onSubmit={installRbs} className="space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Building</span>
                <select
                  className="input-base"
                  value={buildingId}
                  onChange={(event) => {
                    setBuildingId(event.target.value)
                    setFloorId('')
                  }}
                >
                  {assignedBuildings.map((building) => (
                    <option key={building.id} value={building.id}>{building.name}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Floor</span>
                <select className="input-base" value={floorId} onChange={(event) => setFloorId(event.target.value)}>
                  <option value="">Select floor</option>
                  {floors.map((floor) => (
                    <option key={floor.id} value={floor.id}>{floor.floorName}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">RBS code</span>
                <input
                  className="input-base"
                  value={rbsCode}
                  onChange={(event) => setRbsCode(event.target.value)}
                  placeholder="Example: RBS-03"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Installation date</span>
                <input
                  className="input-base"
                  type="date"
                  value={installationDate}
                  onChange={(event) => setInstallationDate(event.target.value)}
                />
              </label>

              <div className="rounded-2xl bg-blue-50 p-3 text-sm text-blue-800">
                Installing in <strong>{selectedBuilding?.name || 'selected building'}</strong>. Current station count: <strong>{stationCount}</strong>
              </div>

              <Button type="submit" variant="contained" fullWidth startIcon={<Plus size={16} />}>
                Install RBS
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ProfilePage() {
  const { currentUser } = useApp()

  return (
    <div>
      <PageHeader title="Profile" subtitle="Technician profile and account summary." />
      <Card className="card max-w-xl">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-700">
              <UserCircle2 size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-slate-900">{currentUser.fullName}</h3>
              <p className="text-sm text-slate-500">{currentUser.role}</p>
            </div>
          </div>
          <div className="mt-6 space-y-3 text-sm text-slate-600">
            <p><span className="font-medium text-slate-800">Email:</span> {currentUser.email}</p>
            <p><span className="font-medium text-slate-800">Role:</span> {currentUser.role}</p>
            <p><span className="font-medium text-slate-800">Assigned buildings:</span> {currentUser.assignedBuildings.length}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function RbsDetailPage() {
  const { rbsId } = useParams()
  const { appState } = useApp()
  const rbs = appState.rbsBoxes.find((item) => item.id === rbsId)

  if (!rbs) return <Navigate to="/records" replace />

  const building = appState.buildings.find((item) => item.id === rbs.buildingId)
  const floor = appState.floors.find((item) => item.id === rbs.floorId)
  const history = [...appState.inspections]
    .filter((inspection) => inspection.rbsId === rbsId)
    .sort((a, b) => new Date(b.inspectionDate) - new Date(a.inspectionDate))
  const latest = history[0]
  const stationStatus = getStatusByRbs(rbs.id, appState.inspections)

  return (
    <div>
      <PageHeader
        title={`${rbs.rbsCode} | ${building?.name || 'Building'} | ${floor?.floorName || 'Floor'}`}
        subtitle="Detailed station information and complete inspection timeline."
      />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">RBS information</h3>
            <div className="space-y-3 text-sm text-slate-600">
              <p><span className="font-medium text-slate-800">Building:</span> {building?.name || '—'}</p>
              <p><span className="font-medium text-slate-800">Floor:</span> {floor?.floorName || '—'}</p>
              <p><span className="font-medium text-slate-800">RBS ID:</span> {rbs.rbsCode}</p>
              <p><span className="font-medium text-slate-800">Installation date:</span> {formatDate(rbs.installationDate)}</p>
              <p className="flex items-center gap-2">
                <span className="font-medium text-slate-800">Current status:</span>
                <StatusBadge label={stationStatus.label} tone={stationStatus.tone} />
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Latest inspection</h3>
            {latest ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Last inspection date</p>
                  <p className="mt-2 font-semibold text-slate-900">{formatDate(latest.inspectionDate)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Technician</p>
                  <p className="mt-2 font-semibold text-slate-900">{latest.technicianName}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Poison type</p>
                  <p className="mt-2 font-semibold text-slate-900">{latest.poisonType || '—'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Treatment status</p>
                  <p className="mt-2 font-semibold text-slate-900">{latest.treatmentStatus}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Cleaning status</p>
                  <p className="mt-2 font-semibold text-slate-900">{latest.cleaningStatus}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Bait condition</p>
                  <p className="mt-2 font-semibold text-slate-900">{latest.baitCondition}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Observations</p>
                  <p className="mt-2 text-slate-700">{latest.observations || '—'}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Photos</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {latest.beforePhoto ? (
                      <img src={latest.beforePhoto} alt="Before treatment" className="h-24 w-24 rounded-xl object-cover" />
                    ) : (
                      <div className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-500">No before-treatment photo</div>
                    )}
                    {latest.afterPhoto ? (
                      <img src={latest.afterPhoto} alt="After treatment" className="h-24 w-24 rounded-xl object-cover" />
                    ) : (
                      <div className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-500">No after-treatment photo</div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No inspection history recorded yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <h3 className="mb-4 text-lg font-semibold text-slate-900">Treatment history</h3>
        <TableContainer component={Paper} className="card">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Technician</TableCell>
                <TableCell>Poison type</TableCell>
                <TableCell>Treatment</TableCell>
                <TableCell>Cleaning</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {history.map((inspection) => (
                <TableRow key={inspection.id}>
                  <TableCell>{formatDate(inspection.inspectionDate)}</TableCell>
                  <TableCell>{inspection.technicianName}</TableCell>
                  <TableCell>{inspection.poisonType || '—'}</TableCell>
                  <TableCell>{inspection.treatmentStatus}</TableCell>
                  <TableCell>{inspection.cleaningStatus}</TableCell>
                </TableRow>
              ))}
              {history.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" className="py-10 text-slate-500">
                    No treatment history available for this RBS station.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </div>
    </div>
  )
}

function App() {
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

export default App
