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

export function BuildingsPage() {
  const { appState, setAppState } = useApp()
  const [form, setForm] = useState({ name: '', buildingCode: '', address: '', totalFloors: 8, siteId: appState.sites?.[0]?.id || '' })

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
      siteId: form.siteId,
      clientId: appState.sites?.find((site) => site.id === form.siteId)?.clientId || '',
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

    setForm({ name: '', buildingCode: '', address: '', totalFloors: 8, siteId: appState.sites?.[0]?.id || '' })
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
              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Site</span>
                <select className="input-base" name="siteId" value={form.siteId} onChange={handleChange}>
                  <option value="">Select site</option>
                  {(appState.sites || []).map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
                </select>
              </label>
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
export function BuildingDetailPage() {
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
export function FloorOverviewPage() {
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
export function RbsDetailPage() {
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

export function ClientDeviceDetailsPage({ rbsId }) {
  const { appState } = useApp()
  const device = appState.rbsBoxes.find((item) => item.id === rbsId)

  if (!device) {
    return <div><PageHeader title="Device not found" subtitle="This QR code does not match an available device." /></div>
  }

  const building = appState.buildings.find((item) => item.id === device.buildingId)
  const floor = appState.floors.find((item) => item.id === device.floorId)

  return (
    <div>
      <PageHeader title={device.rbsCode || 'Device details'} subtitle="Device information" />
      <Card className="card max-w-3xl">
        <CardContent className="p-5">
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <div><dt className="text-sm text-slate-500">Device ID</dt><dd className="mt-1 font-semibold text-slate-900">{device.rbsCode || '—'}</dd></div>
            <div><dt className="text-sm text-slate-500">Device type</dt><dd className="mt-1 font-semibold text-slate-900">{device.type || 'Pest control device'}</dd></div>
            <div><dt className="text-sm text-slate-500">Building</dt><dd className="mt-1 font-semibold text-slate-900">{building?.name || '—'}</dd></div>
            <div><dt className="text-sm text-slate-500">Floor</dt><dd className="mt-1 font-semibold text-slate-900">{floor?.floorName || '—'}</dd></div>
            <div><dt className="text-sm text-slate-500">Location</dt><dd className="mt-1 font-semibold text-slate-900">{device.location || '—'}</dd></div>
            <div><dt className="text-sm text-slate-500">Target pest</dt><dd className="mt-1 font-semibold text-slate-900">{device.targetPest || '—'}</dd></div>
            <div><dt className="text-sm text-slate-500">Purpose</dt><dd className="mt-1 font-semibold text-slate-900">{device.purpose || '—'}</dd></div>
            <div><dt className="text-sm text-slate-500">Status</dt><dd className="mt-1"><StatusBadge label={device.status || 'Unknown'} /></dd></div>
            <div><dt className="text-sm text-slate-500">Installation date</dt><dd className="mt-1 font-semibold text-slate-900">{formatDate(device.installationDate)}</dd></div>
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}