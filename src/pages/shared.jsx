export const statusStyles = {
  green: 'status-green',
  yellow: 'status-yellow',
  red: 'status-red',
  slate: 'status-slate',
}

export const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export const getStatusByRbs = (rbsId, inspections) => {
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

export const downloadCsv = (rows, fileName) => {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [headers.join(',')].concat(rows.map((row) =>
    headers.map((header) => {
      const value = row[header] ?? ''
      return `"${String(value).replace(/"/g, '""')}"`
    }).join(','),
  )).join('\n')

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
