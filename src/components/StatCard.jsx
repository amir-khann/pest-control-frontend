import { Card, CardContent } from '@mui/material'

export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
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
}
