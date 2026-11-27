import { getRows, appendRow, deleteRow } from '../lib/sheets'
import type { Payment } from '../types'

const SHEET = 'payments'

function toPayment(row: Record<string, string>): Payment {
  return {
    id: row.id,
    client_id: row.client_id,
    plan_type: row.plan_type as Payment['plan_type'],
    personal_plan_id: row.personal_plan_id || null,
    month: Number(row.month),
    year: Number(row.year),
    amount: Number(row.amount),
    payment_method: row.payment_method as Payment['payment_method'],
    paid_at: row.paid_at,
    notes: row.notes || null,
  }
}

function toRow(payment: Payment): string[] {
  return [
    payment.id,
    payment.client_id,
    payment.plan_type,
    payment.personal_plan_id ?? '',
    String(payment.month),
    String(payment.year),
    String(payment.amount),
    payment.payment_method,
    payment.paid_at,
    payment.notes ?? '',
  ]
}

export async function getPaymentsByClient(clientId: string): Promise<Payment[]> {
  const rows = await getRows(SHEET)
  return rows
    .filter((r) => r.client_id === clientId)
    .map(toPayment)
    .sort((a, b) => b.year - a.year || b.month - a.month)
}

export async function createPayment(
  payment: Omit<Payment, 'id' | 'paid_at' | 'client' | 'personal_plan'>
): Promise<Payment> {
  const newPayment: Payment = {
    ...payment,
    id: crypto.randomUUID(),
    paid_at: new Date().toISOString(),
  }
  await appendRow(SHEET, toRow(newPayment))
  return newPayment
}

export async function getPaymentsForMonth(month: number, year: number): Promise<Payment[]> {
  const rows = await getRows(SHEET)
  return rows
    .filter((r) => Number(r.month) === month && Number(r.year) === year)
    .map(toPayment)
}

export async function clientPaidMonth(
  clientId: string,
  month: number,
  year: number
): Promise<boolean> {
  const rows = await getRows(SHEET)
  return rows.some(
    (r) =>
      r.client_id === clientId &&
      Number(r.month) === month &&
      Number(r.year) === year &&
      r.plan_type === 'monthly'
  )
}

export async function getMonthlyRevenueLast3(): Promise<
  { month: number; year: number; total: number }[]
> {
  const now = new Date()
  const months = Array.from({ length: 3 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (2 - i), 1)
    return { month: d.getMonth() + 1, year: d.getFullYear() }
  })

  const rows = await getRows(SHEET)
  return months.map(({ month, year }) => {
    const total = rows
      .filter((r) => Number(r.month) === month && Number(r.year) === year)
      .reduce((sum, r) => sum + Number(r.amount), 0)
    return { month, year, total }
  })
}

export async function deletePayment(id: string): Promise<void> {
  const rows = await getRows(SHEET)
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error(`Pago ${id} no encontrado`)
  await deleteRow(SHEET, row._rowIndex)
}
