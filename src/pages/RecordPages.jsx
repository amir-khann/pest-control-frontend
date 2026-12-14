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
import StatusBadge from '../components/StatusBadge'

export function RecordsPage() {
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

  const exportExcel = () => {
    const headers = ['Building', 'Floor', 'RBS ID', 'Technician', 'Inspection Date', 'Treatment', 'Cleaning', 'Bait Condition', 'Next Inspection', 'Status']
    const rows = filteredRecords.map((inspection) => [
      appState.buildings.find((item) => item.id === inspection.buildingId)?.name || '',
      appState.floors.find((item) => item.id === inspection.floorId)?.floorName || '',
      appState.rbsBoxes.find((item) => item.id === inspection.rbsId)?.rbsCode || inspection.rbsId,
      inspection.technicianName,
      inspection.inspectionDate,
      inspection.treatmentStatus,
      inspection.cleaningStatus,
      inspection.baitCondition,
      inspection.nextInspectionDate,
      inspection.status,
    ])
    const table = `<table><thead><tr>${headers.map((header) => `<th>${header}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    const blob = new Blob([table], { type: 'application/vnd.ms-excel;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'inspection-records.xls'
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportPdf = () => {
    window.print()
  }

  return (
    <div>
      <PageHeader
        title="RBS Inspection Records"
        subtitle="Search, filter, and export all inspections across the fleet."
        actions={
          <div className="flex gap-2">
            <Button variant="outlined" startIcon={<Download size={16} />} onClick={exportRecords}>Export CSV</Button>
            <Button variant="outlined" onClick={exportExcel}>Export Excel</Button>
            <Button variant="contained" onClick={exportPdf}>Export PDF</Button>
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
export function TreatmentHistoryPage() {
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