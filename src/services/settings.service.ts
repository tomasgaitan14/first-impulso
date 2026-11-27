import { getRows, appendRow, updateRow } from '../lib/sheets'
import type { Settings } from '../types'

const SHEET = 'settings'

function toSettings(row: Record<string, string>): Settings {
  return {
    id: row.id,
    monthly_price: Number(row.monthly_price),
    updated_at: row.updated_at,
  }
}

function toRow(settings: Settings): string[] {
  return [settings.id, String(settings.monthly_price), settings.updated_at]
}

export async function getSettings(): Promise<Settings> {
  const rows = await getRows(SHEET)
  if (rows.length === 0) {
    const defaults: Settings = {
      id: crypto.randomUUID(),
      monthly_price: 0,
      updated_at: new Date().toISOString(),
    }
    await appendRow(SHEET, toRow(defaults))
    return defaults
  }
  return toSettings(rows[0])
}

export async function updateMonthlyPrice(id: string, price: number): Promise<Settings> {
  const rows = await getRows(SHEET)
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error('Settings no encontradas')
  const updated: Settings = {
    id,
    monthly_price: price,
    updated_at: new Date().toISOString(),
  }
  await updateRow(SHEET, row._rowIndex, toRow(updated))
  return updated
}
