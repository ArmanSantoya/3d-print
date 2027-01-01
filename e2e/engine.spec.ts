import { test, expect } from '@playwright/test'
import { defaultConfig, retentionForDate } from '../src/config'
import { calculateQuote } from '../src/utils/pricingEngine'
import { buildQuotationHtml } from '../src/utils/quoteHtml'
import { validateTray, validateConfig } from '../src/utils/validation'
import { migrateConfig } from '../src/hooks/useConfig'
import { isWithoutReceipt } from '../src/utils/receipt'
import { formFromProject, configForEdit } from '../src/utils/editProject'
import { buildSnapshot } from '../src/utils/quoteSnapshot'

const config = { ...defaultConfig, retentionRate: 0.16 }
const tray = { weight: 100, time: 4, material: 'PLA', printer: 'P1S' }

test('las líneas suman el total en todas las combinaciones', () => {
  for (const includeDesign of [false, true]) {
    for (const applyRetention of [false, true]) {
      for (const additionalServiceAmount of [0, 3000]) {
        for (const weight of [1, 100, 1234]) {
          const q = calculateQuote([{ ...tray, weight }], config, { includeDesign, applyRetention, additionalServiceAmount })
          const trays = q.trayRows.reduce((s, r) => s + r.priceWithMargin, 0)
          expect(trays + q.laborValue + q.designFeeValue + q.additionalServiceValue + q.minimumAdjustment).toBe(q.liquidAmount)
          expect(q.liquidAmount + q.retentionAmount + q.roundingAmount).toBe(q.totalRounded)
        }
      }
    }
  }
})

test('fallas, mano de obra y cobro mínimo', () => {
  const plain = { ...config, failurePercent: 0, minimumCharge: 0 }
  const base = calculateQuote([tray], plain).traysAmount
  expect(calculateQuote([tray], { ...plain, failurePercent: 10 }).traysAmount).toBeGreaterThan(base)
  expect(calculateQuote([tray], { ...plain, laborFee: 2000 }).liquidAmount).toBe(base + 2000)

  const small = calculateQuote([{ ...tray, weight: 5, time: 0.25 }], config)
  expect(small.liquidAmount).toBe(5000)
  expect(small.minimumAdjustment).toBeGreaterThan(0)

  const empty = calculateQuote([{ ...tray, weight: '', time: '' }], { ...config, laborFee: 2000 })
  expect(empty.totalRounded).toBe(0)
})

test('el PDF no muestra margen ni fallas y escapa el texto', () => {
  const quote = calculateQuote([{ ...tray, name: '<b>x</b>' }], config, { includeDesign: true })
  const html = buildQuotationHtml({ quote, projectName: 'A & B' })
  expect(html).not.toMatch(/recargo \(|fallid|ganancia/i)
  expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
  expect(html).toContain('A &amp; B')
})

test('retención por año y migración de la configuración guardada', () => {
  expect(retentionForDate(new Date(2026, 11, 31))).toBe(0.1525)
  expect(retentionForDate(new Date(2027, 0, 1))).toBe(0.16)
  expect(retentionForDate(new Date(2028, 0, 1))).toBe(0.17)

  const old = { ...defaultConfig, configVersion: undefined, retentionRate: 0.1525, electricity: { pricePerKwh: 150 }, minimumCharge: undefined }
  const migrated = migrateConfig(old, new Date(2027, 0, 1))
  expect(migrated.retentionRate).toBe(0.16)
  expect(migrated.electricity.pricePerKwh).toBe(243.3)
  expect(migrated.minimumCharge).toBe(5000)

  const custom = migrateConfig({ ...defaultConfig, retentionRate: 0.1, electricity: { pricePerKwh: 150 } })
  expect(custom.retentionRate).toBe(0.1)
  expect(custom.electricity.pricePerKwh).toBe(150)
})

test('validación de entradas', () => {
  expect(validateTray({ weight: -500, time: 1, hours: 1 })).toBeTruthy()
  expect(validateTray({ weight: 100, time: 0 })).toBeTruthy()
  expect(validateTray({ weight: 100, time: 1, hours: 1, minutes: 0 })).toBeNull()
  expect(validateConfig({ ...config, retentionRate: 15.25 })).toBeTruthy()
  expect(validateConfig(config)).toBeNull()
})

test('detecta proyectos cobrados sin boleta', () => {
  const snap = (applyRetention: boolean) => ({ quote_snapshot: { quote: { applyRetention } } })
  expect(isWithoutReceipt(snap(false))).toBe(true)
  expect(isWithoutReceipt(snap(true))).toBe(false)
  expect(isWithoutReceipt({ liquid_cost: 185397, total_cost: 185397 })).toBe(true)
  expect(isWithoutReceipt({ liquid_cost: 185397, total_cost: 218758 })).toBe(false)
})

test('editar sin cambios conserva el monto guardado', () => {
  const options = { includeDesign: true, applyRetention: false, additionalServiceAmount: 3000 }
  const quote = calculateQuote([{ ...tray, time: 1.33 }], config, options)
  const project = {
    name: 'p',
    total_cost: quote.totalRounded,
    liquid_cost: quote.liquidAmount,
    quote_snapshot: buildSnapshot(quote, config, 'pintado'),
    details: [
      { tray_name: 'a', weight_g: 100, time_hours: 1.33, material: 'PLA', printer: 'P1S' },
      { tray_name: 'vacía', weight_g: 0, time_hours: 0, material: 'PLA', printer: 'P1S' },
    ],
  }
  const form = formFromProject(project)
  expect(form.trayData).toHaveLength(1)
  expect(form.trayData[0]).toMatchObject({ hours: 1, minutes: 20 })

  const newPrices = { ...config, margin: 80, materials: { ...config.materials, PLA: 99000 } }
  expect(calculateQuote(form.trayData, configForEdit(project, newPrices), form.quoteOptions).totalRounded).toBe(quote.totalRounded)
  expect(calculateQuote(form.trayData, configForEdit(project, newPrices, true), form.quoteOptions).totalRounded).toBeGreaterThan(quote.totalRounded)
})
