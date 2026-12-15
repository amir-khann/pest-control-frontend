import { jsPDF } from 'jspdf'

const display = (value) => value === undefined || value === null || value === '' ? 'Not recorded' : String(value)
const dateText = (value) => {
  if (!value) return 'Not recorded'
  const date = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  return date ? `${date[3]}/${date[2]}/${date[1]}` : String(value)
}

const loadPhoto = (source) => new Promise((resolve, reject) => {
  const image = new Image()
  const timeout = setTimeout(() => { image.onload = null; image.onerror = null; reject(new Error('Photo timed out')) }, 10000)
  image.onload = () => {
    clearTimeout(timeout)
    try {
      const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Photo could not be processed')
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve({ data: canvas.toDataURL('image/jpeg', 0.88), width: canvas.width, height: canvas.height })
    } catch (error) { reject(error) }
  }
  image.onerror = () => { clearTimeout(timeout); reject(new Error('Photo could not be loaded')) }
  if (!source.startsWith('data:') && !source.startsWith('blob:')) image.crossOrigin = 'anonymous'
  image.src = source
})

// Every device gets its own clearly labelled section, including its own photos.
export async function createInspectionReport(records, appState, { loadImage = loadPhoto } = {}) {
  if (!records.length) throw new Error('There are no inspection records to export.')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const width = doc.internal.pageSize.getWidth()
  const height = doc.internal.pageSize.getHeight()
  const margin = 15
  const contentWidth = width - margin * 2
  const lookup = (items) => new Map((items || []).map((item) => [item.id, item]))
  const buildings = lookup(appState.buildings)
  const floors = lookup(appState.floors)
  const devices = lookup(appState.rbsBoxes)
  let unavailablePhotos = 0
  let y = margin

  const header = (continuation = false) => {
    doc.setFillColor(22, 43, 74)
    doc.rect(0, 0, width, 27, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.text('HALASCO', margin, 12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(`Inspection report${continuation ? ' - continued' : ''}`, margin, 20)
    doc.setTextColor(28, 38, 51)
    y = 35
  }
  const pageBreak = () => { doc.addPage(); header(true) }
  const ensure = (needed) => { if (y + needed > height - 18) pageBreak() }
  const section = (title) => {
    ensure(13)
    doc.setFillColor(237, 243, 249)
    doc.roundedRect(margin, y, contentWidth, 9, 2, 2, 'F')
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(34, 55, 80)
    doc.text(title, margin + 3, y + 6)
    y += 14
  }
  const field = (label, value) => {
    const text = doc.splitTextToSize(display(value), contentWidth - 47)
    const rowHeight = Math.max(7, text.length * 5 + 2)
    ensure(rowHeight)
    doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.setTextColor(71, 85, 105)
    doc.text(label, margin + 2, y + 4)
    doc.setFont('helvetica', 'normal'); doc.setTextColor(25, 35, 48)
    doc.text(text, margin + 45, y + 4)
    y += rowHeight
  }
  const notes = (value) => {
    const lines = doc.splitTextToSize(display(value), contentWidth - 6)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(25, 35, 48)
    for (const line of lines) { ensure(6); doc.text(line, margin + 2, y + 4); y += 5 }
    y += 4
  }

  for (const [index, inspection] of records.entries()) {
    if (index) doc.addPage()
    header()
    const device = devices.get(inspection.rbsId)
    section(`Device ${index + 1} of ${records.length}`)
    field('Building', buildings.get(inspection.buildingId)?.name || inspection.buildingId)
    field('Floor', floors.get(inspection.floorId)?.floorName || inspection.floorId)
    field('Device', device?.rbsCode || inspection.rbsId)
    field('Device type', device?.type)
    field('Technician', inspection.technicianName)
    field('Inspection date', dateText(inspection.inspectionDate))
    field('Inspection time', inspection.inspectionTime)
    field('Record status', inspection.status)
    field('Next inspection', dateText(inspection.nextInspectionDate))
    section('Inspection results')
    field('Treatment', inspection.treatmentStatus)
    field('Cleaning', inspection.cleaningStatus)
    field('Bait condition', inspection.baitCondition)
    field('Pest activity', inspection.rodentActivity)
    field('Poison type', inspection.poisonType)
    field('Bait brand', inspection.poisonBrand)
    section('Observations')
    notes(inspection.observations)
    section('Inspection photos')
    const photoHeight = 48
    ensure(photoHeight + 10)
    const photoWidth = (contentWidth - 6) / 2
    for (const [photoIndex, [label, source]] of [['Before treatment', inspection.beforePhoto], ['After treatment', inspection.afterPhoto]].entries()) {
      const x = margin + photoIndex * (photoWidth + 6)
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(71, 85, 105)
      doc.text(label, x + 2, y + 4)
      doc.setDrawColor(220, 226, 232)
      doc.rect(x, y + 7, photoWidth, photoHeight)
      if (!source) {
        doc.setFont('helvetica', 'normal'); doc.text('No photo provided', x + 4, y + 17)
        continue
      }
      try {
        const photo = await loadImage(source)
        const scale = Math.min((photoWidth - 4) / photo.width, (photoHeight - 4) / photo.height)
        const w = photo.width * scale; const h = photo.height * scale
        doc.addImage(photo.data, 'JPEG', x + (photoWidth - w) / 2, y + 7 + (photoHeight - h) / 2, w, h)
      } catch {
        unavailablePhotos += 1
        doc.setFont('helvetica', 'normal'); doc.text('Photo unavailable', x + 4, y + 17)
      }
    }
    y += photoHeight + 10
  }
  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(100, 116, 139)
    doc.text(`Generated ${new Date().toLocaleDateString('en-GB')}  |  Page ${page} of ${pageCount}`, margin, height - 8)
  }
  return { doc, unavailablePhotos }
}