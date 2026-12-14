import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, AppBar, Button, Card, CardContent, Paper, Snackbar, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { AlertTriangle, BarChart3, BellRing, Building, Building2, CalendarClock, CalendarDays, CheckCircle2, ClipboardCheck, ClipboardList, Clock3, Download, FileText, LayoutDashboard, LogOut, Map, MapPinned, Menu, Plus, RefreshCcw, Settings, ShieldCheck, UserCircle2, Users, BriefcaseBusiness, QrCode } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../contexts/AppContext'
import QRCode from 'qrcode'
import { Html5Qrcode } from 'html5-qrcode'
import { formatDate, getStatusByRbs, downloadCsv } from './shared'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'

export function DashboardPage() {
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
        title={currentUser.role === 'technician' ? 'Technician dashboard' : 'Management dashboard'}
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