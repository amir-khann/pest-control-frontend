import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { BriefcaseBusiness, Building2, Map, QrCode } from 'lucide-react'
import QRCode from 'qrcode'
import { Html5Qrcode } from 'html5-qrcode'
import { useApp } from '../contexts/AppContext'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import PrintDeviceLabel, { deviceInspectionUrl } from '../components/PrintDeviceLabel'
import { getBuildingsApi, getFloorsApi, getTrapsApi } from '../services/api'
import { formatDate } from './shared'

export function ClientsPage() {
  const { appState, currentUser, addClient, updateClient, deleteClient, addSite } = useApp()
  const [clientForm, setClientForm] = useState({ name: '', code: '' })
  const [siteForm, setSiteForm] = useState({ name: '', code: '', clientId: appState.clients?.[0]?.id || '' })
  const [editingClient, setEditingClient] = useState(null)
  const [clientEditForm, setClientEditForm] = useState({ name: '', code: '', status: 'active' })
  const [companyNotice, setCompanyNotice] = useState(null)
  const createClient = async (event) => {
    event.preventDefault()
    if (!clientForm.name.trim()) return
    const result = await addClient(clientForm)
    setCompanyNotice({ severity: result.success ? 'success' : 'error', message: result.success ? 'Company created.' : result.message })
    if (result.success) setClientForm({ name: '', code: '' })
  }
  const createSite = (event) => { event.preventDefault(); if (!siteForm.name.trim() || !siteForm.clientId) return; addSite(siteForm); setSiteForm((prev) => ({ ...prev, name: '', code: '' })) }

  const companyDialog = <Dialog open={Boolean(editingClient)} onClose={() => setEditingClient(null)} fullWidth maxWidth="sm"><DialogTitle>Edit company</DialogTitle><form onSubmit={saveClientEdit}><DialogContent><div className="grid gap-3 pt-2"><TextField label="Company name" required value={clientEditForm.name} onChange={(event) => setClientEditForm((prev) => ({ ...prev, name: event.target.value }))}/><TextField label="Company code" value={clientEditForm.code} onChange={(event) => setClientEditForm((prev) => ({ ...prev, code: event.target.value }))}/><label className="block text-sm"><span className="mb-2 block">Status</span><select className="input-base" value={clientEditForm.status} onChange={(event) => setClientEditForm((prev) => ({ ...prev, status: event.target.value }))}><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div></DialogContent><DialogActions><Button onClick={() => setEditingClient(null)}>Cancel</Button><Button type="submit" variant="contained">Save changes</Button></DialogActions></form></Dialog>

  const openClientEdit = (client) => {
    setEditingClient(client)
    setClientEditForm({ name: client.name || '', code: client.code || '', status: client.status || 'active' })
  }

  const saveClientEdit = async (event) => {
    event.preventDefault()
    if (!editingClient || !clientEditForm.name.trim()) return
    const result = await updateClient(editingClient.id, { ...clientEditForm, name: clientEditForm.name.trim() })
    setCompanyNotice({ severity: result.success ? 'success' : 'error', message: result.message })
    if (result.success) setEditingClient(null)
  }

  const removeClient = async (client) => {
    if (!window.confirm(`Remove company ${client.name}? Related sites and assignments may be removed.`)) return
    const result = await deleteClient(client.id)
    setCompanyNotice({ severity: result.success ? 'success' : 'error', message: result.message })
  }
  return <div><PageHeader title="Client & site management" subtitle="Manage client organizations and operating sites."/> {companyNotice && <Alert severity={companyNotice.severity} className="mb-4" onClose={() => setCompanyNotice(null)}>{companyNotice.message}</Alert>} {companyDialog}<div className="grid gap-6 xl:grid-cols-[1fr_360px]"><div className="space-y-4">{appState.clients.map((client) => <Card key={client.id} className="card"><CardContent className="p-5"><div className="flex items-start justify-between"><div className="flex items-center gap-3"><BriefcaseBusiness className="text-blue-600"/><div><h3 className="text-lg font-semibold">{client.name}</h3><p className="text-sm text-slate-500">{client.code}</p></div></div><div className="flex items-center gap-2"><StatusBadge label={client.status} tone="green" />{currentUser.role === 'admin' && <><Button size="small" variant="outlined" onClick={() => openClientEdit(client)}>Edit</Button><Button size="small" color="error" variant="outlined" onClick={() => removeClient(client)}>Remove</Button></>}</div></div><div className="mt-4 grid gap-2 sm:grid-cols-2">{appState.sites.filter((site) => site.clientId === client.id).map((site) => <div key={site.id} className="rounded-xl border p-3"><p className="font-medium">{site.name}</p><p className="text-xs text-slate-500">{site.code}</p></div>)}</div></CardContent></Card>)}</div><div className="space-y-4"><Card className="card"><CardContent className="p-5"><h3 className="mb-4 font-semibold">Add client</h3><form onSubmit={createClient} className="space-y-3"><TextField fullWidth label="Client name" value={clientForm.name} onChange={(event) => setClientForm((prev) => ({ ...prev, name: event.target.value }))}/><TextField fullWidth label="Client code" value={clientForm.code} onChange={(event) => setClientForm((prev) => ({ ...prev, code: event.target.value }))}/><Button type="submit" variant="contained" fullWidth>Add client</Button></form></CardContent></Card><Card className="card"><CardContent className="p-5"><h3 className="mb-4 font-semibold">Add site</h3><form onSubmit={createSite} className="space-y-3"><TextField fullWidth label="Site name" value={siteForm.name} onChange={(event) => setSiteForm((prev) => ({ ...prev, name: event.target.value }))}/><TextField fullWidth label="Site code" value={siteForm.code} onChange={(event) => setSiteForm((prev) => ({ ...prev, code: event.target.value }))}/><label className="block text-sm"><span className="mb-2 block">Client</span><select className="input-base" value={siteForm.clientId} onChange={(event) => setSiteForm((prev) => ({ ...prev, clientId: event.target.value }))}>{appState.clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label><Button type="submit" variant="contained" fullWidth>Add site</Button></form></CardContent></Card></div></div></div>
}

export function TrapsPage() {
  const { appState, currentUser, updateRbs, deleteRbs } = useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [companyFilter, setCompanyFilter] = useState('all')
  const [floorFilter, setFloorFilter] = useState('all')
  const [editingRbs, setEditingRbs] = useState(null)
  const [editForm, setEditForm] = useState({ rbsCode: '', type: '', targetPest: '', location: '', captureResult: '', status: 'active' })
  const [notice, setNotice] = useState(null)

  const filteredBuildingIds = appState.buildings
    .filter((building) => companyFilter === 'all' || building.clientId === companyFilter)
    .map((building) => building.id)
  const filteredFloors = appState.floors.filter((floor) => filteredBuildingIds.includes(floor.buildingId))
  const traps = appState.rbsBoxes.filter((rbs) => {
    const building = appState.buildings.find((item) => item.id === rbs.buildingId)
    const matchesSearch = `${rbs.rbsCode} ${rbs.location || ''}`.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = status === 'all' || rbs.status === status
    const matchesCompany = companyFilter === 'all' || building?.clientId === companyFilter
    const matchesFloor = floorFilter === 'all' || rbs.floorId === floorFilter
    return matchesSearch && matchesStatus && matchesCompany && matchesFloor
  })

  const openEdit = (rbs) => {
    setEditingRbs(rbs)
    setEditForm({
      rbsCode: rbs.rbsCode || '',
      type: rbs.type || 'Rodent Station',
      targetPest: rbs.targetPest || 'Rodents',
      location: rbs.location || '',
      captureResult: rbs.captureResult || 'No capture',
      status: rbs.status || 'active',
    })
  }

  const saveEdit = async (event) => {
    event.preventDefault()
    if (!editingRbs || !editForm.rbsCode.trim()) return
    const result = await updateRbs(editingRbs.id, { ...editForm, rbsCode: editForm.rbsCode.trim().toUpperCase() })
    setNotice({ severity: result.success ? 'success' : 'error', message: result.success ? 'RBS station updated.' : result.message })
    if (result.success) setEditingRbs(null)
  }

  const removeRbs = async (rbs) => {
    if (!window.confirm(`Remove ${rbs.rbsCode}? Its inspections and floor-map references will also be removed.`)) return
    const result = await deleteRbs(rbs.id)
    setNotice({ severity: result.success ? 'success' : 'error', message: result.message })
  }

  return <div>
    <PageHeader title="Traps & assets" subtitle="Search, edit, remove, and monitor the trap lifecycle." />
    {notice && <Alert severity={notice.severity} className="mb-4" onClose={() => setNotice(null)}>{notice.message}</Alert>}
    <Card className="card mb-6"><CardContent className="p-5"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <TextField label="Search by ID or location" value={search} onChange={(event) => setSearch(event.target.value)} />
      <label className="block text-sm"><span className="mb-2 block">Company</span><select className="input-base" value={companyFilter} onChange={(event) => { setCompanyFilter(event.target.value); setFloorFilter('all') }}><option value="all">All companies</option>{appState.clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label>
      <label className="block text-sm"><span className="mb-2 block">Floor</span><select className="input-base" value={floorFilter} onChange={(event) => setFloorFilter(event.target.value)}><option value="all">All floors</option>{filteredFloors.map((floor) => <option key={floor.id} value={floor.id}>{floor.floorName}</option>)}</select></label>
      <label className="block text-sm"><span className="mb-2 block">Status</span><select className="input-base" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="damaged">Damaged</option></select></label>
    </div></CardContent></Card>
    <TableContainer component={Paper} className="card"><Table><TableHead><TableRow><TableCell>Asset / Trap ID</TableCell><TableCell>Type</TableCell><TableCell>Target pest</TableCell><TableCell>Location</TableCell><TableCell>Capture result</TableCell><TableCell>Service date</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>{traps.map((rbs) => { const building = appState.buildings.find((item) => item.id === rbs.buildingId); const latest = [...appState.inspections].filter((item) => item.rbsId === rbs.id).sort((a,b) => new Date(b.inspectionDate) - new Date(a.inspectionDate))[0]; return <TableRow key={rbs.id}><TableCell className="font-semibold">{rbs.rbsCode}</TableCell><TableCell>{rbs.type || 'Rodent Station'}</TableCell><TableCell>{rbs.targetPest || 'Rodents'}</TableCell><TableCell>{building?.name || '—'}<br/><span className="text-xs text-slate-500">{rbs.location || 'Unassigned location'}</span></TableCell><TableCell>{rbs.captureResult || 'No capture'}</TableCell><TableCell>{latest ? formatDate(latest.inspectionDate) : '—'}</TableCell><TableCell><select className="input-base py-2" value={rbs.status || 'active'} onChange={(event) => updateRbs(rbs.id, { status: event.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option><option value="damaged">Damaged</option></select></TableCell><TableCell align="right"><div className="flex justify-end gap-2"><Button size="small" variant="outlined" onClick={() => openEdit(rbs)}>Edit</Button>{currentUser.role === 'admin' && <Button size="small" color="error" variant="outlined" onClick={() => removeRbs(rbs)}>Remove</Button>}</div></TableCell></TableRow> })}</TableBody></Table></TableContainer>
    <Dialog open={Boolean(editingRbs)} onClose={() => setEditingRbs(null)} fullWidth maxWidth="sm"><DialogTitle>Edit RBS station</DialogTitle><form onSubmit={saveEdit}><DialogContent><div className="grid gap-3 pt-2 sm:grid-cols-2"><TextField label="RBS code" required value={editForm.rbsCode} onChange={(event) => setEditForm((prev) => ({ ...prev, rbsCode: event.target.value }))}/><TextField label="Type" value={editForm.type} onChange={(event) => setEditForm((prev) => ({ ...prev, type: event.target.value }))}/><TextField label="Target pest" value={editForm.targetPest} onChange={(event) => setEditForm((prev) => ({ ...prev, targetPest: event.target.value }))}/><TextField label="Location" value={editForm.location} onChange={(event) => setEditForm((prev) => ({ ...prev, location: event.target.value }))}/><TextField label="Capture result" value={editForm.captureResult} onChange={(event) => setEditForm((prev) => ({ ...prev, captureResult: event.target.value }))}/><label className="block text-sm"><span className="mb-2 block">Status</span><select className="input-base" value={editForm.status} onChange={(event) => setEditForm((prev) => ({ ...prev, status: event.target.value }))}><option value="active">Active</option><option value="inactive">Inactive</option><option value="damaged">Damaged</option></select></label></div></DialogContent><DialogActions><Button onClick={() => setEditingRbs(null)}>Cancel</Button><Button type="submit" variant="contained">Save changes</Button></DialogActions></form></Dialog>
  </div>
}

export function QrManagementPage() {
  const [message, setMessage] = useState('')
  const [scanning, setScanning] = useState(false)
  const [buildingId, setBuildingId] = useState('')
  const [floorId, setFloorId] = useState('')
  const [locationData, setLocationData] = useState({ buildings: [], floors: [], devices: [] })
  const [loadingLocations, setLoadingLocations] = useState(true)
  const [locationError, setLocationError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const scannerRef = useRef(null)

  useEffect(() => {
    let active = true
    setLoadingLocations(true)
    setLocationError('')
    Promise.all([getBuildingsApi(), getFloorsApi(), getTrapsApi()])
      .then(([buildings, floors, devices]) => {
        if (![buildings, floors, devices].every(Array.isArray)) throw new Error('Invalid data returned by the server.')
        if (active) setLocationData({ buildings, floors, devices })
      })
      .catch(() => {
        if (active) {
          setLocationData({ buildings: [], floors: [], devices: [] })
          setLocationError('Unable to load buildings, floors and devices. Check your connection and sign-in, then retry.')
        }
      })
      .finally(() => { if (active) setLoadingLocations(false) })
    return () => { active = false }
  }, [retryCount])

  const availableFloors = locationData.floors.filter((floor) => floor.buildingId === buildingId)
  const filteredDevices = locationData.devices.filter((device) =>
    (!buildingId || device.buildingId === buildingId) && (!floorId || device.floorId === floorId),
  )
  const buildingsById = new globalThis.Map(locationData.buildings.map((building) => [building.id, building]))
  const floorsById = new globalThis.Map(locationData.floors.map((floor) => [floor.id, floor]))

  const downloadQr = async (rbs) => { const url = await QRCode.toDataURL(deviceInspectionUrl(rbs.id), { width: 320 }); const link = document.createElement('a'); link.href = url; link.download = `${rbs.rbsCode}.png`; link.click(); setMessage(`${rbs.rbsCode} QR code downloaded.`) }
  const startScanner = async () => { try { const scanner = new Html5Qrcode('qr-reader'); scannerRef.current = scanner; await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 250 }, (decodedText) => { setMessage(`QR detected: ${decodedText}`); scanner.stop().catch(() => {}); setScanning(false) }); setScanning(true) } catch { setMessage('Camera access is unavailable. QR download remains available.') } }
  const stopScanner = async () => { if (scannerRef.current) await scannerRef.current.stop().catch(() => {}); setScanning(false) }

  return (
    <div>
      <PageHeader title="QR management" subtitle="Download or print labels for installed devices." />
      {message && <p className="mb-4 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700">{message}</p>}
      {locationError && <Alert severity="error" className="mb-4" action={<Button color="inherit" size="small" onClick={() => setRetryCount((count) => count + 1)}>Retry</Button>}>{locationError}</Alert>}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="card">
          <CardContent className="p-5">
            <h3 className="mb-4 font-semibold">Trap QR codes</h3>
            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <label htmlFor="qr-building-filter" className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Building</span>
                <select id="qr-building-filter" className="input-base" value={buildingId} disabled={loadingLocations || !!locationError} onChange={(event) => { setBuildingId(event.target.value); setFloorId('') }}>
                  <option value="">All buildings</option>
                  {locationData.buildings.map((building) => <option key={building.id} value={building.id}>{building.name}</option>)}
                </select>
              </label>
              <label htmlFor="qr-floor-filter" className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Floor</span>
                <select id="qr-floor-filter" className="input-base" value={floorId} onChange={(event) => setFloorId(event.target.value)} disabled={!buildingId || loadingLocations || !!locationError}>
                  <option value="">{buildingId ? 'All floors' : 'Select a building first'}</option>
                  {availableFloors.map((floor) => <option key={floor.id} value={floor.id}>{floor.floorName || `Floor ${floor.floorNumber}`}</option>)}
                </select>
              </label>
            </div>
            <p className="mb-4 text-sm text-slate-500" aria-live="polite">{loadingLocations ? 'Loading locations and devices…' : locationError ? 'Location data is unavailable.' : `${filteredDevices.length} ${filteredDevices.length === 1 ? 'device' : 'devices'} found`}</p>
            {!loadingLocations && !locationError && (filteredDevices.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No devices found for the selected location.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredDevices.map((rbs) => {
                  const building = buildingsById.get(rbs.buildingId)
                  const floor = floorsById.get(rbs.floorId)
                  return (
                    <Card key={rbs.id} variant="outlined">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3"><QrCode className="text-blue-600" /><h3 className="font-semibold">{rbs.rbsCode}</h3></div>
                        <p className="mt-2 text-sm text-slate-500">{building?.name || 'Unknown building'} · {floor?.floorName || 'Unknown floor'}</p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button size="small" variant="outlined" onClick={() => downloadQr(rbs)}>Download QR</Button>
                          <PrintDeviceLabel device={rbs} building={building} floor={floor} size="small" variant="contained" />
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="card h-fit">
          <CardContent className="p-5">
            <h3 className="mb-4 font-semibold">QR scanner demo</h3>
            <div id="qr-reader" className="min-h-64 rounded-xl bg-slate-100" />
            <div className="mt-4">{scanning ? <Button variant="outlined" color="error" onClick={stopScanner}>Stop camera</Button> : <Button variant="contained" onClick={startScanner}>Start camera</Button>}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function FloorMapsPage() {
  const { appState, setAppState } = useApp()
  const [buildingId, setBuildingId] = useState(appState.buildings[0]?.id || '')
  const [floorId, setFloorId] = useState(appState.floors.find((floor) => floor.buildingId === appState.buildings[0]?.id)?.id || '')
  const [trapStatus, setTrapStatus] = useState('all')
  const floors = appState.floors.filter((floor) => floor.buildingId === buildingId)
  const floorPlan = appState.floorPlans?.find((plan) => plan.floorId === floorId)
  const traps = appState.rbsBoxes.filter((rbs) => rbs.floorId === floorId && (trapStatus === 'all' || rbs.status === trapStatus))
  const uploadPlan = (event) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setAppState((prev) => ({ ...prev, floorPlans: [...(prev.floorPlans || []).filter((plan) => plan.floorId !== floorId), { id: `plan-${floorId}`, buildingId, floorId, name: file.name, image: reader.result, markers: floorPlan?.markers || [] }] })); reader.readAsDataURL(file) }
  const addMarker = (event) => { const rect = event.currentTarget.getBoundingClientRect(); const x = ((event.clientX - rect.left) / rect.width) * 100; const y = ((event.clientY - rect.top) / rect.height) * 100; const available = traps[0]; if (!available) return; setAppState((prev) => ({ ...prev, floorPlans: [...(prev.floorPlans || []).filter((plan) => plan.floorId !== floorId), { id: `plan-${floorId}`, buildingId, floorId, name: floorPlan?.name || 'Floor plan', image: floorPlan?.image || '', markers: [...(floorPlan?.markers || []), { rbsId: available.id, x, y }] }] })) }
  return <div><PageHeader title="Floor plans & trap locations" subtitle="Upload a plan and place trap markers."/><div className="mb-6 grid gap-3 md:grid-cols-3"><label className="block text-sm"><span className="mb-2 block">Building</span><select className="input-base" value={buildingId} onChange={(event) => { setBuildingId(event.target.value); setFloorId(appState.floors.find((floor) => floor.buildingId === event.target.value)?.id || '') }}>{appState.buildings.map((building) => <option key={building.id} value={building.id}>{building.name}</option>)}</select></label><label className="block text-sm"><span className="mb-2 block">Floor</span><select className="input-base" value={floorId} onChange={(event) => setFloorId(event.target.value)}>{floors.map((floor) => <option key={floor.id} value={floor.id}>{floor.floorName}</option>)}</select></label><label className="block text-sm"><span className="mb-2 block">Trap status</span><select className="input-base" value={trapStatus} onChange={(event) => setTrapStatus(event.target.value)}><option value="all">All traps</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="damaged">Damaged</option></select></label></div><div className="grid gap-6 lg:grid-cols-[1fr_300px]"><Card className="card"><CardContent className="p-5"><div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">Interactive floor plan</h3><label className="cursor-pointer rounded-xl border px-3 py-2 text-sm">Upload plan<input type="file" accept="image/*" className="hidden" onChange={uploadPlan}/></label></div><div className="relative flex min-h-96 cursor-crosshair items-center justify-center rounded-2xl border bg-slate-50" onClick={addMarker}>{floorPlan?.image ? <img src={floorPlan.image} alt="Floor plan" className="max-h-[500px] w-full object-contain"/> : <div className="text-center"><Map className="mx-auto text-slate-400"/><p className="mt-3 text-sm text-slate-500">Upload a plan, then click to place a marker.</p></div>}<div className="absolute inset-0">{floorPlan?.markers?.filter((marker) => traps.some((rbs) => rbs.id === marker.rbsId)).map((marker) => { const rbs = appState.rbsBoxes.find((item) => item.id === marker.rbsId); return <span key={`${marker.rbsId}-${marker.x}-${marker.y}`} className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-xs font-bold text-white" style={{ left: `${marker.x}%`, top: `${marker.y}%` }}>{rbs?.rbsCode?.replace(/[^0-9]/g, '') || '•'}</span> })}</div></div></CardContent></Card><Card className="card h-fit"><CardContent className="p-5"><h3 className="mb-4 font-semibold">Trap legend</h3>{traps.map((rbs) => <div key={rbs.id} className="mb-2 flex items-center justify-between rounded-xl border p-3"><span>{rbs.rbsCode}</span><StatusBadge label={rbs.status || 'active'} tone={rbs.status === 'damaged' ? 'red' : rbs.status === 'inactive' ? 'slate' : 'green'}/></div>)}</CardContent></Card></div></div>
}

export function TasksPage() {
  const { appState, addTask, updateTask } = useApp()
  const [form, setForm] = useState({ title: '', buildingId: appState.buildings[0]?.id || '', rbsId: appState.rbsBoxes[0]?.id || '', technicianId: appState.users.find((user) => user.role === 'technician')?.id || '', scheduledDate: new Date().toISOString().slice(0,10), status: 'Planned', notes: '' })
  const createTask = (event) => { event.preventDefault(); if (!form.title || !form.rbsId) return; const technician = appState.users.find((user) => user.id === form.technicianId); addTask({ ...form, technicianName: technician?.fullName || '' }); setForm((prev) => ({ ...prev, title: '', notes: '' })) }
  return <div><PageHeader title="Tasks & services" subtitle="Plan, assign, and monitor service activities."/><div className="grid gap-6 xl:grid-cols-[1fr_360px]"><TableContainer component={Paper} className="card"><Table><TableHead><TableRow><TableCell>Task</TableCell><TableCell>Trap</TableCell><TableCell>Technician</TableCell><TableCell>Date</TableCell><TableCell>Status</TableCell></TableRow></TableHead><TableBody>{(appState.tasks || []).map((task) => { const rbs = appState.rbsBoxes.find((item) => item.id === task.rbsId); return <TableRow key={task.id}><TableCell><strong>{task.title}</strong><br/><span className="text-xs text-slate-500">{task.notes}</span></TableCell><TableCell>{rbs?.rbsCode}</TableCell><TableCell>{task.technicianName}</TableCell><TableCell>{formatDate(task.scheduledDate)}</TableCell><TableCell><select className="input-base py-2" value={task.status} onChange={(event) => updateTask(task.id, { status: event.target.value })}><option>Planned</option><option>In Progress</option><option>Completed</option><option>Cancelled</option></select></TableCell></TableRow> })}</TableBody></Table></TableContainer><Card className="card h-fit"><CardContent className="p-5"><h3 className="mb-4 font-semibold">Create task</h3><form onSubmit={createTask} className="space-y-3"><TextField fullWidth label="Task title" value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}/><label className="block text-sm"><span className="mb-2 block">Building</span><select className="input-base" value={form.buildingId} onChange={(event) => setForm((prev) => ({ ...prev, buildingId: event.target.value, rbsId: '' }))}>{appState.buildings.map((building) => <option key={building.id} value={building.id}>{building.name}</option>)}</select></label><label className="block text-sm"><span className="mb-2 block">Trap</span><select className="input-base" value={form.rbsId} onChange={(event) => setForm((prev) => ({ ...prev, rbsId: event.target.value }))}>{appState.rbsBoxes.filter((rbs) => rbs.buildingId === form.buildingId).map((rbs) => <option key={rbs.id} value={rbs.id}>{rbs.rbsCode}</option>)}</select></label><label className="block text-sm"><span className="mb-2 block">Technician</span><select className="input-base" value={form.technicianId} onChange={(event) => setForm((prev) => ({ ...prev, technicianId: event.target.value }))}>{appState.users.filter((user) => user.role === 'technician').map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}</select></label><TextField fullWidth type="date" label="Scheduled date" value={form.scheduledDate} onChange={(event) => setForm((prev) => ({ ...prev, scheduledDate: event.target.value }))} InputLabelProps={{ shrink: true }}/><TextField fullWidth multiline minRows={3} label="Notes" value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}/><Button type="submit" variant="contained" fullWidth>Create task</Button></form></CardContent></Card></div></div>
}

export function ClientDashboardPage() {
  const { appState, currentUser } = useApp()
  const buildingIds = currentUser.assignedBuildings?.length ? currentUser.assignedBuildings : appState.buildings.map((building) => building.id)
  const buildings = appState.buildings.filter((building) => buildingIds.includes(building.id))
  const traps = appState.rbsBoxes.filter((rbs) => buildingIds.includes(rbs.buildingId))
  const inspections = appState.inspections.filter((inspection) => buildingIds.includes(inspection.buildingId))
  const tasks = (appState.tasks || []).filter((task) => buildingIds.includes(task.buildingId))
  const active = traps.filter((rbs) => rbs.status === 'active').length
  const damaged = traps.filter((rbs) => rbs.status === 'damaged').length
  const completed = tasks.filter((task) => task.status === 'Completed').length
  return <div><PageHeader title="Client overview" subtitle="Service operations and trap performance for assigned locations."/><div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Card className="card"><CardContent className="p-5"><p className="text-sm text-slate-500">Registered sites</p><p className="mt-3 text-3xl font-bold">{new Set(buildings.map((building) => building.siteId)).size}</p></CardContent></Card><Card className="card"><CardContent className="p-5"><p className="text-sm text-slate-500">Total traps</p><p className="mt-3 text-3xl font-bold">{traps.length}</p></CardContent></Card><Card className="card"><CardContent className="p-5"><p className="text-sm text-slate-500">Active / damaged</p><p className="mt-3 text-3xl font-bold">{active} / {damaged}</p></CardContent></Card><Card className="card"><CardContent className="p-5"><p className="text-sm text-slate-500">Completed tasks</p><p className="mt-3 text-3xl font-bold">{completed}</p></CardContent></Card></div><div className="grid gap-4 md:grid-cols-2"><Card className="card"><CardContent className="p-5"><h3 className="font-semibold">Recent activity</h3><div className="mt-4 space-y-3">{inspections.slice(0,5).map((item) => <div key={item.id} className="text-sm"><p className="font-medium">{appState.rbsBoxes.find((rbs) => rbs.id === item.rbsId)?.rbsCode}</p><p className="text-xs text-slate-500">{formatDate(item.inspectionDate)} • {item.treatmentStatus}</p></div>)}</div></CardContent></Card><Card className="card"><CardContent className="p-5"><h3 className="font-semibold">Upcoming services</h3><div className="mt-4 space-y-3">{tasks.filter((task) => task.status !== 'Completed').map((task) => <div key={task.id} className="flex justify-between rounded-xl border p-3"><div><p className="font-medium">{task.title}</p><p className="text-xs text-slate-500">{formatDate(task.scheduledDate)}</p></div><StatusBadge label={task.status} tone={task.status === 'In Progress' ? 'yellow' : 'slate'}/></div>)}</div></CardContent></Card></div></div>
}

export function ClientLocationsPage() {
  const { appState } = useApp()
  return <div><PageHeader title="Sites & buildings" subtitle="Locations available to this client."/><div className="grid gap-4 md:grid-cols-2">{appState.buildings.map((building) => <Card key={building.id} className="card"><CardContent className="p-5"><Building2 className="text-blue-600"/><h3 className="mt-3 font-semibold">{building.name}</h3><p className="mt-2 text-sm text-slate-500">{building.address}</p></CardContent></Card>)}</div></div>
}

export function ClientServicesPage() {
  const { appState } = useApp()
  return <div><PageHeader title="Service activities" subtitle="Recent inspection and capture activity."/><div className="space-y-3">{appState.inspections.slice(0,10).map((item) => <Card key={item.id} className="card"><CardContent className="p-4"><div className="flex justify-between"><p className="font-semibold">{appState.rbsBoxes.find((rbs) => rbs.id === item.rbsId)?.rbsCode || item.rbsId}</p><StatusBadge label={item.status || 'Submitted'} tone="green"/></div><p className="mt-2 text-sm text-slate-500">{formatDate(item.inspectionDate)} • {item.technicianName}</p></CardContent></Card>)}</div></div>
}
