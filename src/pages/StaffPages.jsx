import { useEffect, useMemo, useRef, useState } from 'react'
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

export function TechniciansPage() {
  const { appState, currentUser, addTechnician, updateTechnician, deleteTechnician } = useApp()
  const allBuildingIds = appState.buildings.map((building) => building.id)
  const [form, setForm] = useState({ fullName: '', email: '', password: 'tech123', assignedBuildings: allBuildingIds.length ? [allBuildingIds[0]] : [] })
  const [message, setMessage] = useState('')
  const [editingPerson, setEditingPerson] = useState(null)
  const [personForm, setPersonForm] = useState({ fullName: '', email: '', accountStatus: 'active', password: '', assignedBuildings: [] })

  const staff = appState.users.filter((user) => user.role === 'technician')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.assignedBuildings.length) {
      setMessage('Please assign at least one building.')
      return
    }

    const result = await addTechnician({ ...form, assignedBuildings: [...new Set(form.assignedBuildings)] })
    setMessage(result.message)
    if (result.success) {
      setForm({ fullName: '', email: '', password: 'tech123', assignedBuildings: allBuildingIds.length ? [allBuildingIds[0]] : [] })
    }
  }

  const openPersonEdit = (person) => {
    setEditingPerson(person)
    setPersonForm({
      fullName: person.fullName || '',
      email: person.email || '',
      accountStatus: person.accountStatus || 'active',
      password: '',
      assignedBuildings: person.assignedBuildings || [],
    })
  }

  const savePersonEdit = async (event) => {
    event.preventEvent?.()
    event.preventDefault()
    if (!editingPerson || !personForm.fullName.trim() || !personForm.email.trim()) return
    const payload = {
      fullName: personForm.fullName.trim(),
      email: personForm.email.trim(),
      accountStatus: personForm.accountStatus,
      assignedBuildings: personForm.assignedBuildings,
    }
    if (personForm.password) payload.password = personForm.password
    const result = await updateTechnician(editingPerson.id, payload)
    setMessage(result.message)
    if (result.success) setEditingPerson(null)
  }

  const removePerson = async (person) => {
    if (!window.confirm(`Remove employee ${person.fullName}?`)) return
    const result = await deleteTechnician(person.id)
    setMessage(result.message)
  }

  const handlePersonBuildingsChange = (event) => {
    setPersonForm((prev) => ({ ...prev, assignedBuildings: Array.from(event.target.selectedOptions).map((option) => option.value) }))
  }

  const handleAssignedBuildingsChange = (event) => {
    const selected = Array.from(event.target.selectedOptions).map((option) => option.value)
    if (selected.includes('__all__')) {
      setForm((prev) => ({ ...prev, assignedBuildings: [...allBuildingIds] }))
      return
    }
    setForm((prev) => ({ ...prev, assignedBuildings: selected }))
  }

  const toggleAllBuildings = () => {
    const selectAll = form.assignedBuildings.length !== allBuildingIds.length
    setForm((prev) => ({ ...prev, assignedBuildings: selectAll ? [...allBuildingIds] : [] }))
  }

  return (
    <div>
      <PageHeader title="Technician management" subtitle="Create, assign, and monitor technician productivity." />

      <Dialog open={Boolean(editingPerson)} onClose={() => setEditingPerson(null)} fullWidth maxWidth="sm"><DialogTitle>Edit employee</DialogTitle><form onSubmit={savePersonEdit}><DialogContent><div className="grid gap-3 pt-2"><TextField label="Full name" required value={personForm.fullName} onChange={(event) => setPersonForm((prev) => ({ ...prev, fullName: event.target.value }))}/><TextField label="Email" required type="email" value={personForm.email} onChange={(event) => setPersonForm((prev) => ({ ...prev, email: event.target.value }))}/><TextField label="New password (optional)" type="password" value={personForm.password} onChange={(event) => setPersonForm((prev) => ({ ...prev, password: event.target.value }))}/><label className="block text-sm"><span className="mb-2 block">Account status</span><select className="input-base" value={personForm.accountStatus} onChange={(event) => setPersonForm((prev) => ({ ...prev, accountStatus: event.target.value }))}><option value="active">Active</option><option value="inactive">Inactive</option></select></label><label className="block text-sm"><span className="mb-2 block">Assigned buildings</span><select className="input-base min-h-32" multiple value={personForm.assignedBuildings} onChange={handlePersonBuildingsChange}>{appState.buildings.map((building) => <option key={building.id} value={building.id}>{building.name}</option>)}</select></label></div></DialogContent><DialogActions><Button onClick={() => setEditingPerson(null)}>Cancel</Button><Button type="submit" variant="contained">Save changes</Button></DialogActions></form></Dialog>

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
                    <div className="flex items-center gap-2"><StatusBadge label={person.accountStatus === 'active' ? 'Active' : 'Inactive'} tone={person.accountStatus === 'active' ? 'green' : 'slate'} />{currentUser.role === 'admin' && <><Button size="small" variant="outlined" onClick={() => openPersonEdit(person)}>Edit</Button><Button size="small" color="error" variant="outlined" onClick={() => removePerson(person)}>Remove</Button></>}</div>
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
                <span className="mb-2 block">Assigned buildings (multi-select)</span>
                <select className="input-base min-h-[150px]" multiple value={form.assignedBuildings} onChange={handleAssignedBuildingsChange}>
                  <option value="__all__">All buildings</option>
                  {appState.buildings.map((building) => (
                    <option key={building.id} value={building.id}>{building.name}</option>
                  ))}
                </select>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{form.assignedBuildings.length} building(s) selected</span>
                  <button type="button" className="text-blue-600 hover:text-blue-700" onClick={toggleAllBuildings}>
                    {form.assignedBuildings.length === allBuildingIds.length ? 'Clear all' : 'Select all'}
                  </button>
                </div>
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
export function ReportsPage() {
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
      <PageHeader title="Reports & alerts" subtitle="Operational signals for overdue, upcoming, and non-compliant stations." actions={<Button component={Link} to="/records" variant="contained" startIcon={<Download size={16} />}>Download inspection reports</Button>} />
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