export default function Breadcrumb({ items }) {
  return (
    <div className="border-b border-slate-200 bg-white px-5 py-3 md:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        {items.map((item, index) => (
          <div key={`${item.path}-${index}`} className="flex items-center gap-2">
            {index > 0 && <span className="text-slate-300">/</span>}
            <span className={index === items.length - 1 ? 'font-semibold text-slate-800' : 'text-slate-500'}>{item.label}</span>
          </div>
        ))}
      </nav>
    </div>
  )
}
