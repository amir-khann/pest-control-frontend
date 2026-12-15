import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createInspectionReport } from '../src/utils/inspectionReport.js'

const records = [{
  id: 'inspection-1', buildingId: 'building-1', floorId: 'floor-1', rbsId: 'device-1',
  technicianName: 'Technician', inspectionDate: '2026-12-15', treatmentStatus: 'Completed',
  cleaningStatus: 'Cleaned', baitCondition: 'Good', rodentActivity: 'No',
  observations: 'No pest activity observed.', beforePhoto: 'photo-before', afterPhoto: 'photo-after',
}]
const appState = {
  buildings: [{ id: 'building-1', name: 'SF-01' }],
  floors: [{ id: 'floor-1', floorName: 'GF' }],
  rbsBoxes: [{ id: 'device-1', rbsCode: 'RBS-001', type: 'Rodent Station' }],
}

test('inspection PDF embeds before and after photos', async () => {
  const image = await readFile(new URL('../src/assets/hero.png', import.meta.url))
  const photo = `data:image/png;base64,${image.toString('base64')}`
  const loaded = []
  const { doc, unavailablePhotos } = await createInspectionReport(records, appState, {
    loadImage: async (source) => { loaded.push(source); return { data: photo, width: 100, height: 100 } },
  })
  assert.deepEqual(loaded, ['photo-before', 'photo-after'])
  assert.equal(unavailablePhotos, 0)
  assert.ok(doc.getNumberOfPages() >= 1)
  assert.ok(Buffer.from(doc.output('arraybuffer')).includes(Buffer.from('/Subtype /Image')))
})

test('unavailable photos are counted and do not prevent the report downloading', async () => {
  const { doc, unavailablePhotos } = await createInspectionReport(records, appState, {
    loadImage: async () => { throw new Error('unavailable') },
  })
  assert.equal(unavailablePhotos, 2)
  assert.ok(doc.output('arraybuffer').byteLength > 0)
})

test('an empty report is rejected', async () => {
  await assert.rejects(createInspectionReport([], appState), /no inspection records/i)
})