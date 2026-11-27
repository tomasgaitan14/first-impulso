import { getRows, appendRow, updateRow } from '../lib/sheets'
import type { PersonalPlan, PlanStatus } from '../types'

const SHEET = 'personal_plans'

function toPlan(row: Record<string, string>): PersonalPlan {
  return {
    id: row.id,
    client_id: row.client_id,
    days_per_week: Number(row.days_per_week),
    objective: row.objective,
    price: Number(row.price),
    start_date: row.start_date,
    end_date: row.end_date,
    status: row.status as PlanStatus,
    created_at: row.created_at,
  }
}

function toRow(plan: PersonalPlan): string[] {
  return [
    plan.id,
    plan.client_id,
    String(plan.days_per_week),
    plan.objective,
    String(plan.price),
    plan.start_date,
    plan.end_date,
    plan.status,
    plan.created_at,
  ]
}

export async function getActivePlanByClient(clientId: string): Promise<PersonalPlan | null> {
  const rows = await getRows(SHEET)
  const row = rows.find((r) => r.client_id === clientId && r.status === 'active')
  return row ? toPlan(row) : null
}

export async function getPlanHistoryByClient(clientId: string): Promise<PersonalPlan[]> {
  const rows = await getRows(SHEET)
  return rows
    .filter((r) => r.client_id === clientId)
    .map(toPlan)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function createPersonalPlan(
  plan: Omit<PersonalPlan, 'id' | 'created_at' | 'client'>
): Promise<PersonalPlan> {
  const newPlan: PersonalPlan = {
    ...plan,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  }
  await appendRow(SHEET, toRow(newPlan))
  return newPlan
}

export async function updatePlanStatus(id: string, status: PlanStatus): Promise<void> {
  const rows = await getRows(SHEET)
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error(`Plan ${id} no encontrado`)
  const updated: PersonalPlan = { ...toPlan(row), status }
  await updateRow(SHEET, row._rowIndex, toRow(updated))
}
