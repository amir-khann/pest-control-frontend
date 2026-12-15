import { useEffect, useRef, useState } from 'react'
import { Button } from '@mui/material'
import QRCode from 'qrcode'

export const deviceInspectionUrl = (id) => {
  const base = (import.meta.env.VITE_APP_URL?.trim() || window.location.origin).replace(/\/+$/, '')
  const inspectionPath = `/new-inspection?rbsId=${encodeURIComponent(id)}`
  return `${base}/login?redirect=${encodeURIComponent(inspectionPath)}`
}

const labelStyles = `
  .device-label, .device-label * { box-sizing: border-box; }
  .device-label { width: 100%; max-width: 720px; margin: auto; padding: 4%; border: 2px solid #e3e3e3; border-radius: 22px; background: #fff; color: #111; font-family: Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .device-label .label-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 5%; }
  .device-label .label-brand { font-size: clamp(18px, 3.5vw, 29px); font-weight: 800; }
  .device-label .label-badge { padding: 8px 14px; border-radius: 24px; background: #d7f3e1; color: #15803d; font-weight: 700; white-space: nowrap; }
  .device-label .label-content { display: flex; align-items: center; gap: 4%; }
  .device-label .label-qr { width: 35%; flex-shrink: 0; border: 1px solid #ededed; border-radius: 18px; }
  .device-label .label-details { min-width: 0; overflow-wrap: anywhere; }
  .device-label h2 { margin: 0 0 12px; font-size: clamp(18px, 3vw, 28px); font-weight: 700; line-height: 1.2; }
  .device-label p { margin: 8px 0; color: #595959; font-size: clamp(13px, 2vw, 19px); line-height: 1.3; }
  .device-label .label-footer { margin-top: 5%; padding-top: 4%; border-top: 1px solid #e7e7e7; text-align: center; color: #595959; font-size: clamp(13px, 2vw, 19px); }
  @media print { .device-label { break-inside: avoid; } }
`

const createLabel = (doc, device, building, floor, qrCode) => {
  const label = doc.createElement('div')
  label.className = 'device-label'
  // Only fixed markup is parsed; device data is inserted as text below.
  label.innerHTML = '<div class="label-header"><div class="label-brand">HALASCO</div><div class="label-badge">Device label</div></div><div class="label-content"><img class="label-qr" alt="Inspection QR code"><div class="label-details"><h2></h2><p class="label-code"></p><p class="label-building"></p><p class="label-floor"></p></div></div><div class="label-footer">Scan to open the inspection form</div>'
  const stationType = /^(RBS|MMU)(?:-|$)/i.exec(device.rbsCode || '')?.[1]?.toUpperCase()
  label.querySelector('h2').textContent = stationType ? `${stationType} station` : 'Pest control device'
  label.querySelector('.label-code').textContent = `Device ID: ${device.rbsCode || '—'}`
  label.querySelector('.label-building').textContent = `Building: ${building?.name || 'Unknown'}`
  label.querySelector('.label-floor').textContent = `Floor: ${floor?.floorName ?? floor?.floorNumber ?? 'Unknown'}`
  if (qrCode) label.querySelector('img').src = qrCode
  return label
}

export function DeviceLabelPreview({ device, building, floor, qrCode }) {
  const containerRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    const style = document.createElement('style')
    style.textContent = labelStyles
    container.replaceChildren(style, createLabel(document, device, building, floor, qrCode))
    return () => container.replaceChildren()
  }, [device, building, floor, qrCode])

  return <div ref={containerRef} aria-label="QR device label preview" />
}

export default function PrintDeviceLabel({ device, building, floor, ...buttonProps }) {
  const [error, setError] = useState('')

  const printLabel = async () => {
    setError('')
    const printWindow = window.open('', '_blank', 'width=850,height=600')
    if (!printWindow) {
      setError('Allow pop-ups to print the device label.')
      return
    }

    try {
      const doc = printWindow.document
      doc.title = `Halasco device label - ${device.rbsCode}`
      const style = doc.createElement('style')
      style.textContent = `
        body { margin: 0; padding: 24px; font-family: Arial, sans-serif; color: #111; }
        @page { margin: 8mm; }
        @media print { body { padding: 0; } }
        ${labelStyles}
      `
      doc.head.appendChild(style)
      const label = createLabel(doc, device, building, floor)
      doc.body.appendChild(label)
      const image = label.querySelector('img')
      const qrCode = await QRCode.toDataURL(deviceInspectionUrl(device.id), { width: 400, margin: 4, errorCorrectionLevel: 'M' })
      image.onload = () => { printWindow.focus(); printWindow.print() }
      image.onerror = () => { printWindow.close(); setError('Unable to prepare the QR label. Please try again.') }
      image.src = qrCode
    } catch {
      printWindow.close()
      setError('Unable to prepare the QR label. Please try again.')
    }
  }

  return <div><Button {...buttonProps} onClick={printLabel} disabled={!device?.id || buttonProps.disabled}>Print QR code</Button>{error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}</div>
}