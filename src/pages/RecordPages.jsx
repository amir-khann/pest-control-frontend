import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, AppBar, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Snackbar, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { AlertTriangle, BarChart3, BellRing, Building, Building2, CalendarClock, CalendarDays, CheckCircle2, ClipboardCheck, ClipboardList, Clock3, Download, FileText, LayoutDashboard, LogOut, Map, MapPinned, Menu, Plus, RefreshCcw, Settings, ShieldCheck, UserCircle2, Users, BriefcaseBusiness, QrCode } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../contexts/AppContext'
import QRCode from 'qrcode'
import { Html5Qrcode } from 'html5-qrcode'
import { formatDate, getStatusByRbs, downloadCsv } from './shared'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { getInspectionsApi } from '../services/api'

export function RecordsPage() {
  const { appState, currentUser } = useApp()
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [rbsFilter, setRbsFilter] = useState('all')
  const [technicianFilter, setTechnicianFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [expanded, setExpanded] = useState({})
  const [clientRecords, setClientRecords] = useState([])
  const [clientError, setClientError] = useState('')
  const [clientLoading, setClientLoading] = useState(false)
  const [reportBusy, setReportBusy] = useState(false)
  const [reportNotice, setReportNotice] = useState(null)
  const [reportPreview, setReportPreview] = useState(null)
  const isClient = ['client_admin', 'client_viewer'].includes(currentUser.role)

  useEffect(() => {
    if (!isClient) return
    let active = true
    setClientRecords([])
    setClientError('')
    setClientLoading(true)
    getInspectionsApi().then((records) => {
      if (!Array.isArray(records)) throw new Error('Invalid inspection data')
      if (active) setClientRecords(records)
    }).catch(() => {
      if (active) setClientError('Unable to load inspection records. Please check your connection and sign in again.')
    }).finally(() => { if (active) setClientLoading(false) })
    return () => { active = false }
  }, [isClient, currentUser.id])

  const inspections = isClient ? clientRecords : appState.inspections

  const rowsPerPage = 6

  const filteredGroups = useMemo(() => {
    const groups = new globalThis.Map()
    for (const inspection of inspections) {
      if (isClient && inspection.status !== 'Submitted') continue
      const legacyFloorKey = [
        inspection.buildingId || '',
        inspection.floorId || '',
        inspection.inspectionDate || '',
        inspection.inspectionTime || '',
        inspection.technicianId || '',
        inspection.status || '',
      ].join('|')
      const key = inspection.floorInspectionId || (inspection.floorId ? `floor-record|${legacyFloorKey}` : inspection.id)
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(inspection)
    }
    const matchesFilters = (inspection) => {
      const building = appState.buildings.find((item) => item.id === inspection.buildingId)
      const matchesBuilding = buildingFilter === 'all' || building?.id === buildingFilter
      const matchesRbs = rbsFilter === 'all' || inspection.rbsId === rbsFilter
      const matchesTechnician = technicianFilter === 'all' || inspection.technicianId === technicianFilter
      const matchesStatus = statusFilter === 'all' || inspection.treatmentStatus === statusFilter
      const matchesDateFrom = !dateFrom || inspection.inspectionDate >= dateFrom
      const matchesDateTo = !dateTo || inspection.inspectionDate <= dateTo

      return matchesBuilding && matchesRbs && matchesTechnician && matchesStatus && matchesDateFrom && matchesDateTo
    }
    return [...groups.entries()].filter(([, inspections]) => inspections.some(matchesFilters)).map(([id, inspections]) => ({ id, inspections }))
  }, [appState, inspections, isClient, buildingFilter, rbsFilter, technicianFilter, statusFilter, dateFrom, dateTo])

  const filteredRecords = filteredGroups.flatMap((group) => group.inspections)
  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / rowsPerPage))
  const visibleRows = filteredGroups.slice((page - 1) * rowsPerPage, page * rowsPerPage)

  useEffect(() => { setPage(1) }, [buildingFilter, rbsFilter, technicianFilter, statusFilter, dateFrom, dateTo])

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

  const exportPdf = async (records, filename) => {
    setReportBusy(true)
    setReportNotice(null)
    try {
      const { createInspectionReport } = await import('../utils/inspectionReport')
      const { doc, unavailablePhotos } = await createInspectionReport(records, appState)
      doc.save(filename)
      if (unavailablePhotos) {
        setReportNotice({ severity: 'warning', message: `Report downloaded, but ${unavailablePhotos} photo(s) could not be loaded and are marked unavailable.` })
      }
    } catch (error) {
      setReportNotice({ severity: 'error', message: error.message || 'Unable to generate the report.' })
    } finally {
      setReportBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Inspection Records"
        subtitle="Filter inspections and download a detailed PDF report with photos. CSV and Excel contain data only."
        actions={
          <div className="flex gap-2">
            <Button variant="outlined" startIcon={<Download size={16} />} onClick={exportRecords}>Export CSV</Button>
            <Button variant="outlined" onClick={exportExcel}>Export Excel</Button>
            <Button variant="outlined" disabled={clientLoading || !!clientError || !filteredRecords.length} onClick={() => setReportPreview({ title: 'Inspection report preview', records: filteredRecords, filename: 'halasco-inspection-report.pdf' })}>View report</Button>
            <Button variant="contained" disabled={reportBusy || clientLoading || !!clientError || !filteredRecords.length} onClick={() => exportPdf(filteredRecords, 'halasco-inspection-report.pdf')}>{reportBusy ? 'Preparing PDF…' : 'Download PDF with photos'}</Button>
          </div>
        }
      />
      {clientError && <Alert severity="error" className="mb-4">{clientError}</Alert>}
      {reportNotice && <Alert severity={reportNotice.severity} className="mb-4" onClose={() => setReportNotice(null)}>{reportNotice.message}</Alert>}
      <Dialog open={Boolean(reportPreview)} onClose={() => setReportPreview(null)} fullWidth maxWidth="lg">
        <DialogTitle>{reportPreview?.title || 'Inspection report'}</DialogTitle>
        <DialogContent dividers>
          {reportPreview && <div className="space-y-4">
            {reportPreview.records.map((inspection) => {
              const building = appState.buildings.find((item) => item.id === inspection.buildingId)
              const floor = appState.floors.find((item) => item.id === inspection.floorId)
              const rbs = appState.rbsBoxes.find((item) => item.id === inspection.rbsId)
              return <Card key={inspection.id} variant="outlined"><CardContent className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{rbs?.rbsCode || inspection.rbsId}</h3><p className="mt-1 text-sm text-slate-500">{building?.name || '—'} · {floor?.floorName || '—'}</p></div><StatusBadge label={inspection.status || 'Submitted'} /></div><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm"><p><strong>Date:</strong> {formatDate(inspection.inspectionDate)}</p><p><strong>Technician:</strong> {inspection.technicianName || '—'}</p><p><strong>Poison:</strong> {inspection.poisonType || '—'}</p><p><strong>Treatment:</strong> {inspection.treatmentStatus || '—'}</p><p><strong>Cleaning:</strong> {inspection.cleaningStatus || '—'}</p><p><strong>Bait condition:</strong> {inspection.baitCondition || '—'}</p><p><strong>Activity:</strong> {inspection.rodentActivity || '—'}</p><p><strong>Next inspection:</strong> {formatDate(inspection.nextInspectionDate)}</p></div>{inspection.observations && <p className="mt-4 text-sm"><strong>Observations:</strong> {inspection.observations}</p>}</CardContent></Card>
            })}
          </div>}
        </DialogContent>
        <DialogActions><Button onClick={() => setReportPreview(null)}>Close</Button>{reportPreview && <Button variant="contained" startIcon={<Download size={16} />} disabled={reportBusy} onClick={() => exportPdf(reportPreview.records, reportPreview.filename)}>{reportBusy ? 'Preparing PDF…' : 'Download PDF'}</Button>}</DialogActions>
      </Dialog>
      {clientLoading && <p className="mb-4 text-sm text-slate-500">Loading inspection records…</p>}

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
                {[...new globalThis.Map(inspections.filter((item) => item.technicianId && item.technicianName).map((item) => [item.technicianId, item.technicianName])).entries()].map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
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
            {visibleRows.map(({ id, inspections }) => {
              const inspection = inspections[0]
              const isFloor = Boolean(inspection.floorInspectionId) || String(id).startsWith('floor-record|') || inspections.length > 1
              const aggregate = (field) => {
                const values = [...new Set(inspections.map((item) => item[field]).filter(Boolean))]
                return values.length > 1 ? 'Mixed' : values[0] || '—'
              }
              const building = appState.buildings.find((item) => item.id === inspection.buildingId)
              const floor = appState.floors.find((item) => item.id === inspection.floorId)
              const rbs = appState.rbsBoxes.find((item) => item.id === inspection.rbsId)
              return (
                <Fragment key={id}><TableRow hover>
                  <TableCell>{building?.name || '—'}</TableCell>
                  <TableCell>{floor?.floorName || '—'}</TableCell>
                  <TableCell>{isFloor ? `Floor inspection (${inspections.length} devices)` : (rbs?.rbsCode || inspection.rbsId)}</TableCell>
                  <TableCell>{inspection.technicianName}</TableCell>
                  <TableCell>{formatDate(inspection.inspectionDate)}</TableCell>
                  <TableCell>{inspection.poisonType}</TableCell>
                  <TableCell>{aggregate('treatmentStatus')}</TableCell>
                  <TableCell>{aggregate('cleaningStatus')}</TableCell>
                  <TableCell>{formatDate(inspection.nextInspectionDate)}</TableCell>
                  <TableCell>
                    <StatusBadge label={inspection.status || 'Submitted'} tone={inspection.status === 'Draft' ? 'yellow' : 'green'} />
                  </TableCell>
                  <TableCell>
                    {isFloor ? <Button size="small" aria-expanded={Boolean(expanded[id])} onClick={() => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))}>{expanded[id] ? 'Hide devices' : 'View devices'}</Button> : <Link to={`/rbs/${inspection.rbsId}`} className="text-blue-600 hover:text-blue-700">
                      View
                    </Link>}
                    <Button size="small" onClick={() => setReportPreview({ title: isFloor ? 'Floor inspection report' : 'RBS inspection report', records: inspections, filename: `halasco-inspection-${String(id).replace(/[^a-zA-Z0-9_-]/g, '-')}.pdf` })}>View report</Button>
                    <Button size="small" disabled={reportBusy} onClick={() => exportPdf(inspections, `halasco-inspection-${String(id).replace(/[^a-zA-Z0-9_-]/g, '-')}.pdf`)}>Download report</Button>
                  </TableCell>
                </TableRow>
                {isFloor && expanded[id] && <TableRow><TableCell colSpan={11}>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <h3 className="mb-3 font-semibold">Device inspection results</h3>
                    <div className="overflow-x-auto"><Table size="small"><TableHead><TableRow><TableCell>Device</TableCell><TableCell>Treatment</TableCell><TableCell>Cleaning</TableCell><TableCell>Bait condition</TableCell><TableCell>Activity</TableCell><TableCell>Observations</TableCell></TableRow></TableHead><TableBody>
                      {inspections.map((item) => <TableRow key={item.id}><TableCell>{appState.rbsBoxes.find((device) => device.id === item.rbsId)?.rbsCode || item.rbsId}</TableCell><TableCell>{item.treatmentStatus}</TableCell><TableCell>{item.cleaningStatus}</TableCell><TableCell>{item.baitCondition}</TableCell><TableCell>{item.rodentActivity}</TableCell><TableCell>{item.observations || '—'}</TableCell></TableRow>)}
                    </TableBody></Table></div>
                  </div>
                </TableCell></TableRow>}</Fragment>
              )
            })}
            {!clientLoading && !clientError && visibleRows.length === 0 && <TableRow><TableCell colSpan={11} align="center">No inspection records found.</TableCell></TableRow>}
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