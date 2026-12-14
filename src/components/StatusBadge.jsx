const statusStyles = {
  green: 'status-green',
  yellow: 'status-yellow',
  red: 'status-red',
  slate: 'status-slate',
}

export default function StatusBadge({ label, tone = 'slate' }) {
  return <span className={statusStyles[tone] || statusStyles.slate}>{label}</span>
}
