import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Alert, AppBar, Button, Card, CardContent, Checkbox, FormControlLabel, Paper, Snackbar, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { AlertTriangle, BarChart3, BellRing, Building, Building2, CalendarClock, CalendarDays, CheckCircle2, ClipboardCheck, ClipboardList, Clock3, Download, FileText, LayoutDashboard, LogOut, Map, MapPinned, Menu, Plus, RefreshCcw, Settings, ShieldCheck, UserCircle2, Users, BriefcaseBusiness, QrCode } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../contexts/AppContext'
import QRCode from 'qrcode'
import { Html5Qrcode } from 'html5-qrcode'
import { formatDate, getStatusByRbs, downloadCsv } from './shared'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import PrintDeviceLabel, { DeviceLabelPreview, deviceInspectionUrl } from '../components/PrintDeviceLabel'

const defaultDeviceInspection = {
  treatmentStatus: 'Completed',
  cleaningStatus: 'Cleaned',
  baitCondition: 'Good',
  rodentActivity: 'No',
  observations: '',
  beforePhoto: '',
  afterPhoto: '',
}

export function NewInspectionPage() {
  const { appState, currentUser, addInspection, addFloorInspections } = useApp()
  const location = useLocation()
  const [snackbar, setSnackbar] = useState({ open: false, message: '' })
  const [floorMode, setFloorMode] = useState(false)
  const [deviceInspectionValues, setDeviceInspectionValues] = useState({})
  const [selectedDeviceIds, setSelectedDeviceIds] = useState([])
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

  useEffect(() => {
    setDeviceInspectionValues((previous) => {
      const next = { ...previous }
      for (const device of availableRbs) {
        if (!next[device.id]) {
          next[device.id] = { ...defaultDeviceInspection }
        }
      }
      return next
    })
  }, [selectedFloorId, appState.rbsBoxes])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const rbsIdFromQr = params.get('rbsId')
    if (!rbsIdFromQr) return

    const matchedRbs = appState.rbsBoxes.find((rbs) => rbs.id === rbsIdFromQr)
    if (!matchedRbs) {
      setSnackbar({ open: true, message: 'Scanned QR was not found in your available RBS list.' })
      return
    }

    setValue('buildingId', matchedRbs.buildingId)
    setValue('floorId', matchedRbs.floorId)
    setValue('rbsId', matchedRbs.id)
  }, [location.search, appState.rbsBoxes, setValue])

  const handleBuildingChange = (event) => {
    const nextBuildingId = event.target.value
    setValue('buildingId', nextBuildingId)
    setValue('floorId', '')
    setValue('rbsId', '')
    setDeviceInspectionValues({})
    setSelectedDeviceIds([])
  }

  const handleFloorChange = (event) => {
    const nextFloorId = event.target.value
    setValue('floorId', nextFloorId)
    setValue('rbsId', '')
    setDeviceInspectionValues({})
    setSelectedDeviceIds([])
  }

  const toggleDeviceSelection = (deviceId) => {
    setSelectedDeviceIds((previous) => {
      if (previous.includes(deviceId)) return previous.filter((id) => id !== deviceId)
      return [...previous, deviceId]
    })
  }

  const selectAllDevices = () => {
    setSelectedDeviceIds(availableRbs.map((device) => device.id))
  }

  const clearSelectedDevices = () => {
    setSelectedDeviceIds([])
  }

  const updateDeviceInspection = (deviceId, field, value) => {
    setDeviceInspectionValues((previous) => ({
      ...previous,
      [deviceId]: { ...previous[deviceId], [field]: value },
    }))
  }

  const handleDeviceFileUpload = (deviceId, field, event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => updateDeviceInspection(deviceId, field, reader.result)
    reader.readAsDataURL(file)
  }

  const handleFileUpload = (field, event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => setValue(field, reader.result)
    reader.readAsDataURL(file)
  }

  const onSubmit = async (values, event) => {
    const action = event.nativeEvent.submitter?.name || 'submit'

    if (!values.buildingId) {
      setSnackbar({ open: true, message: 'Building is required.' })
      return
    }

    if (!values.floorId) {
      setSnackbar({ open: true, message: 'Floor is required.' })
      return
    }

    if (!floorMode && !values.rbsId) {
      setSnackbar({ open: true, message: 'RBS box is required.' })
      return
    }

    if (!values.inspectionDate) {
      setSnackbar({ open: true, message: 'Inspection date is required.' })
      return
    }

    const floorInspections = floorMode
      ? availableRbs
          .filter((device) => selectedDeviceIds.includes(device.id))
          .map((device) => ({ ...defaultDeviceInspection, ...deviceInspectionValues[device.id], rbsId: device.id }))
      : []

    if (floorMode && !availableRbs.length) {
      setSnackbar({ open: true, message: 'There are no installed devices on the selected floor.' })
      return
    }

    if (floorMode && !floorInspections.length) {
      setSnackbar({ open: true, message: 'Select at least one device to inspect.' })
      return
    }

    const inspectionsToValidate = floorMode ? floorInspections : [{ ...values, rbsId: values.rbsId }]
    for (const inspectionData of inspectionsToValidate) {
      const deviceName = appState.rbsBoxes.find((device) => device.id === inspectionData.rbsId)?.rbsCode
      if (['Completed', 'Pending'].includes(inspectionData.treatmentStatus) && !values.poisonType) {
        setSnackbar({ open: true, message: `Poison type is required when treatment is performed${floorMode ? ` for ${deviceName || 'a device'}` : ''}.` })
        return
      }
      if (!inspectionData.cleaningStatus) {
        setSnackbar({ open: true, message: `Cleaning status is required${floorMode ? ` for ${deviceName || 'a device'}` : ''}.` })
        return
      }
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

    const result = floorMode
      ? await addFloorInspections({
          buildingId: values.buildingId,
          floorId: values.floorId,
          inspectionDate: values.inspectionDate,
          inspectionTime: values.inspectionTime,
          poisonType: values.poisonType,
          poisonBrand: values.poisonBrand || '',
          nextInspectionDate: values.nextInspectionDate,
          beforePhoto: values.beforePhoto || '',
          afterPhoto: values.afterPhoto || '',
          status: inspection.status,
          inspections: floorInspections,
        })
      : await addInspection(inspection)
    if (!result.success) {
      setSnackbar({ open: true, message: result.message || 'Unable to submit inspection.' })
      return
    }

    setSnackbar({ open: true, message: action === 'draft' ? (floorMode ? `Draft saved for ${result.inspections.length} devices.` : 'Draft saved successfully.') : result.message })
    reset()
    if (floorMode) {
      setDeviceInspectionValues({})
      setSelectedDeviceIds([])
    }
  }

  return (
    <div>
      <PageHeader title={floorMode ? 'Floor inspection' : 'New inspection'} subtitle={floorMode ? 'Select the devices inspected on this floor and record their results.' : 'Record inspection, cleaning, and treatment status for a selected RBS station.'} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button type="button" variant={!floorMode ? 'contained' : 'outlined'} onClick={() => setFloorMode(false)}>Single device</Button>
        <Button type="button" variant={floorMode ? 'contained' : 'outlined'} onClick={() => { setFloorMode(true); setValue('rbsId', ''); setSelectedDeviceIds([]) }}>Inspect selected devices on floor</Button>
      </div>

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

              {!floorMode && <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">RBS box ID</span>
                <select
                  className="input-base"
                  {...register('rbsId')}
                  onChange={(event) => setValue('rbsId', event.target.value)}
                  value={watch('rbsId') || ''}
                >
                  <option value="">Select RBS</option>
                  {availableRbs.map((rbs) => (
                    <option key={rbs.id} value={rbs.id}>{rbs.rbsCode}</option>
                  ))}
                </select>
                {errors.rbsId && <span className="mt-1 block text-xs text-red-600">{errors.rbsId.message}</span>}
              </label>}
            </div>
            {floorMode && selectedFloorId && (
              <div className="mt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold text-slate-900">Devices to inspect</h4>
                  <div className="flex items-center gap-2 text-sm"><span className="text-slate-500">{selectedDeviceIds.length} of {availableRbs.length} selected</span><Button size="small" type="button" onClick={selectAllDevices}>Select all</Button><Button size="small" type="button" onClick={clearSelectedDevices}>Clear</Button></div>
                </div>
                {availableRbs.map((device) => {
                  const deviceValues = { ...defaultDeviceInspection, ...deviceInspectionValues[device.id] }
                  return (
                    <Card key={device.id} variant="outlined">
                      <CardContent className="space-y-3 p-4">
                        <div className="flex items-center justify-between gap-3"><FormControlLabel control={<Checkbox checked={selectedDeviceIds.includes(device.id)} onChange={() => toggleDeviceSelection(device.id)} />} label={<span className="font-semibold text-slate-900">{device.rbsCode}</span>} /><span className="text-xs text-slate-500">{selectedDeviceIds.includes(device.id) ? 'Selected for inspection' : 'Not selected'}</span></div>
                        {selectedDeviceIds.includes(device.id) && <>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                          <label className="block text-sm"><span className="mb-1 block">Treatment</span><select className="input-base" value={deviceValues.treatmentStatus || ''} onChange={(event) => updateDeviceInspection(device.id, 'treatmentStatus', event.target.value)}><option value="Completed">Completed</option><option value="Pending">Pending</option><option value="Not Required">Not Required</option></select></label>
                          <label className="block text-sm"><span className="mb-1 block">Cleaning</span><select className="input-base" value={deviceValues.cleaningStatus || ''} onChange={(event) => updateDeviceInspection(device.id, 'cleaningStatus', event.target.value)}><option value="Cleaned">Cleaned</option><option value="Not Cleaned">Not Cleaned</option></select></label>
                          <label className="block text-sm"><span className="mb-1 block">Bait condition</span><select className="input-base" value={deviceValues.baitCondition || ''} onChange={(event) => updateDeviceInspection(device.id, 'baitCondition', event.target.value)}><option value="Good">Good</option><option value="Consumed">Consumed</option><option value="Damaged">Damaged</option><option value="Expired">Expired</option></select></label>
                          <label className="block text-sm"><span className="mb-1 block">Rodent activity</span><select className="input-base" value={deviceValues.rodentActivity || ''} onChange={(event) => updateDeviceInspection(device.id, 'rodentActivity', event.target.value)}><option value="No">No</option><option value="Yes">Yes</option><option value="Low">Low</option><option value="Moderate">Moderate</option><option value="High">High</option></select></label>
                        </div>
                        <TextField fullWidth size="small" label={`Observations for ${device.rbsCode}`} value={deviceValues.observations || ''} onChange={(event) => updateDeviceInspection(device.id, 'observations', event.target.value)} />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block text-xs text-slate-600">Before-treatment photo<input type="file" accept="image/*" className="mt-1 block w-full" onChange={(event) => handleDeviceFileUpload(device.id, 'beforePhoto', event)} /></label>
                          <label className="block text-xs text-slate-600">After-treatment photo<input type="file" accept="image/*" className="mt-1 block w-full" onChange={(event) => handleDeviceFileUpload(device.id, 'afterPhoto', event)} /></label>
                        </div>
                        </>}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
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
              {!floorMode && <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Treatment status</span>
                <select className="input-base" {...register('treatmentStatus')}>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Not Required">Not Required</option>
                </select>
              </label>}
              {!floorMode && <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Cleaning status</span>
                <select className="input-base" {...register('cleaningStatus', { required: 'Cleaning status is required.' })}>
                  <option value="">Select status</option>
                  <option value="Cleaned">Cleaned</option>
                  <option value="Not Cleaned">Not Cleaned</option>
                </select>
                {errors.cleaningStatus && <span className="mt-1 block text-xs text-red-600">{errors.cleaningStatus.message}</span>}
              </label>}
              {!floorMode && <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Bait condition</span>
                <select className="input-base" {...register('baitCondition')}>
                  <option value="Good">Good</option>
                  <option value="Consumed">Consumed</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Expired">Expired</option>
                </select>
              </label>}
              {!floorMode && <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Rodent activity</span>
                <select className="input-base" {...register('rodentActivity')}>
                  <option value="No">No</option>
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                </select>
              </label>}
              <TextField label="Next inspection date" type="date" {...register('nextInspectionDate')} InputLabelProps={{ shrink: true }} />
            </div>
            {!floorMode && <div className="mt-4">
              <TextField fullWidth label="Observations / comments" multiline minRows={4} {...register('observations')} />
            </div>}
          </CardContent>
        </Card>

        {!floorMode && <Card className="card">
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
        </Card>}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" name="draft" variant="outlined" size="large">Save as Draft</Button>
          <Button type="submit" name="submit" variant="contained" size="large">Submit Inspection</Button>
        </div>
      </form>

      <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity="success" onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}>{snackbar.message}</Alert>
      </Snackbar>
    </div>
  )
}
export function MyInspectionsPage() {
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
export function AssignedBuildingsPage() {
  const { appState, currentUser, addRbs } = useApp()
  const assignedBuildings = appState.buildings.filter((building) => currentUser.assignedBuildings.includes(building.id))
  const [buildingId, setBuildingId] = useState(assignedBuildings[0]?.id || '')
  const [floorId, setFloorId] = useState('')
  const [stationType, setStationType] = useState('RBS')
  const [stationCode, setStationCode] = useState('')
  const [installationDate, setInstallationDate] = useState(new Date().toISOString().slice(0, 10))
  const [message, setMessage] = useState('')
  const [qrData, setQrData] = useState(null)
  const [existingDeviceId, setExistingDeviceId] = useState('')

  const floors = appState.floors.filter((floor) => floor.buildingId === buildingId)
  const selectedBuilding = assignedBuildings.find((building) => building.id === buildingId)
  const stationCount = appState.rbsBoxes.filter((rbs) => rbs.buildingId === buildingId).length
  const existingDevices = appState.rbsBoxes.filter((rbs) => rbs.buildingId === buildingId)
  const existingDevice = existingDevices.find((rbs) => rbs.id === existingDeviceId)

  const installRbs = async (event) => {
    event.preventDefault()

    if (!buildingId || !floorId || !stationCode.trim()) {
      setMessage('Building, floor, station type, and station code are required.')
      return
    }

    const normalizedCode = stationCode.trim().toUpperCase()
    const formattedRbsCode = `${stationType}-${normalizedCode}`

    const result = await addRbs({
      buildingId,
      floorId,
      rbsCode: formattedRbsCode,
      installationDate,
    })

    setMessage(result.message)
    if (result.success) {
      setStationCode('')
      try {
        const loginRedirectUrl = deviceInspectionUrl(result.rbs.id)
        const qrCode = await QRCode.toDataURL(loginRedirectUrl, { width: 400, margin: 4, errorCorrectionLevel: 'M' })
        setQrData({ device: result.rbs, building: selectedBuilding, floor: appState.floors.find((floor) => floor.id === floorId), rbsCode: result.rbs.rbsCode, qrCode, link: loginRedirectUrl })
      } catch {
        setQrData(null)
        setMessage('RBS created, but QR generation failed. Please retry from QR Management.')
      }
    }
  }

  const downloadGeneratedQr = () => {
    if (!qrData?.qrCode) return
    const link = document.createElement('a')
    link.href = qrData.qrCode
    link.download = `${qrData.rbsCode || 'rbs'}-qr.png`
    link.click()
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
                    setExistingDeviceId('')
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
                <span className="mb-2 block">Station type</span>
                <select className="input-base" value={stationType} onChange={(event) => setStationType(event.target.value)}>
                  <option value="RBS">RBS</option>
                  <option value="MMU">MMU</option>
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Station code</span>
                <input
                  className="input-base"
                  value={stationCode}
                  onChange={(event) => setStationCode(event.target.value)}
                  placeholder="Example: 03"
                />
                <p className="mt-1 text-xs text-slate-500">Generated ID preview: {stationType}-{stationCode || 'XX'}</p>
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

            <div className="mt-6 border-t border-slate-200 pt-5">
              <h4 className="font-semibold text-slate-900">Print an existing device label</h4>
              <label className="mt-3 block text-sm font-medium text-slate-700">
                <span className="mb-2 block">Device in selected building</span>
                <select className="input-base" value={existingDeviceId} onChange={(event) => setExistingDeviceId(event.target.value)}>
                  <option value="">Select device</option>
                  {existingDevices.map((device) => <option key={device.id} value={device.id}>{device.rbsCode} · {appState.floors.find((floor) => floor.id === device.floorId)?.floorName || 'Unknown floor'}</option>)}
                </select>
              </label>
              <div className="mt-3"><PrintDeviceLabel device={existingDevice} building={selectedBuilding} floor={appState.floors.find((floor) => floor.id === existingDevice?.floorId)} variant="outlined" disabled={!existingDevice} /></div>
            </div>

            {qrData?.qrCode && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">QR ready for printing: {qrData.rbsCode}</p>
                <p className="mt-1 text-xs text-slate-500">This QR opens the inspection form directly for this RBS.</p>
                <div className="mt-3"><DeviceLabelPreview device={qrData.device} building={qrData.building} floor={qrData.floor} qrCode={qrData.qrCode} /></div>
                <div className="mt-3 flex gap-2">
                  <Button variant="outlined" fullWidth onClick={downloadGeneratedQr}>Download QR only</Button>
                  <PrintDeviceLabel device={qrData.device} building={qrData.building} floor={qrData.floor} variant="contained" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
export function ProfilePage() {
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