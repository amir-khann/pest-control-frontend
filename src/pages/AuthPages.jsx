import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Alert, AppBar, Button, Card, CardContent, CircularProgress, Paper, Snackbar, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material'
import { AlertTriangle, BarChart3, BellRing, Building, Building2, CalendarClock, CalendarDays, CheckCircle2, ClipboardCheck, ClipboardList, Clock3, Download, FileText, LayoutDashboard, LogOut, Map, MapPinned, Menu, Plus, RefreshCcw, Settings, ShieldCheck, UserCircle2, Users, BriefcaseBusiness, QrCode } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../contexts/AppContext'
import logoImage from '../assets/hero.png'
import QRCode from 'qrcode'
import { Html5Qrcode } from 'html5-qrcode'
import { formatDate, getStatusByRbs, downloadCsv } from './shared'

export function LoginPage() {
  const { login, apiLoading } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [credentials, setCredentials] = useState({ email: 'admin@halasco.com', password: 'admin123' })
  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target
    setCredentials((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    const result = await login(credentials.email, credentials.password)

    if (!result.success) {
      setError(result.message)
      return
    }

    const params = new URLSearchParams(location.search)
    const requestedRedirect = params.get('redirect')
    const safeRedirect = requestedRedirect && requestedRedirect.startsWith('/') ? requestedRedirect : ''

    if (safeRedirect) {
      const [redirectPath, redirectQuery = ''] = safeRedirect.split('?')
      const redirectParams = new URLSearchParams(redirectQuery)
      const isClientDeviceScan = ['client_admin', 'client_viewer'].includes(result.role)
        && redirectPath === '/new-inspection'
        && redirectParams.has('rbsId')

      if (redirectPath === '/new-inspection' && result.role !== 'technician' && !isClientDeviceScan) {
        setError('Please sign in with a technician account to submit inspection details.')
        return
      }

      navigate(safeRedirect, { replace: true })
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
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src={logoImage} alt="Halasco logo" className="h-9 w-9 object-contain" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Company</p>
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
            <Button
              variant="outlined"
              size="small"
              onClick={() => setCredentials({ email: 'client@acme.com', password: 'client123' })}
              className="w-full"
            >
              Client Demo
            </Button>
          </div>

          <Button type="submit" variant="contained" fullWidth size="large" disabled={apiLoading} sx={{ backgroundColor: '#2563eb', borderRadius: 2, py: 1.5 }}>
            {apiLoading ? <span className="inline-flex items-center gap-2"><CircularProgress size={18} color="inherit" /> Signing in...</span> : 'Sign in'}
          </Button>
        </form>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          <p className="font-medium">Demo credentials</p>
          <div className="mt-3 space-y-2">
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Admin</p>
              <p className="mt-1 break-all">admin@halasco.com / admin123</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Technician</p>
              <p className="mt-1 break-all">muhammad.imran@halasco.com / tech123</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Client</p>
              <p className="mt-1 break-all">client@acme.com / client123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}