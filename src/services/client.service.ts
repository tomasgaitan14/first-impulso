import { getRows, appendRow, updateRow } from '../lib/sheets'
import type { Client, ClientStatus } from '../types'

const SHEET = 'clients'

function toClient(row: Record<string, string>): Client {
  return {
    id: row.id,
    name: row.name,
    dni: row.dni,
    phone: row.phone,
    join_date: row.join_date || null,
    birth_date: row.birth_date,
    status: row.status as ClientStatus,
    created_at: row.created_at,
  }
}

function toRow(client: Client): string[] {
  return [
    client.id,
    client.name,
    client.dni,
    client.phone,
    client.join_date ?? '',
    client.birth_date,
    client.status,
    client.created_at,
  ]
}

export async function getClients(): Promise<Client[]> {
  const rows = await getRows(SHEET)
  return rows.map(toClient).sort((a, b) => a.name.localeCompare(b.name))
}

export async function getClientById(id: string): Promise<Client> {
  const rows = await getRows(SHEET)
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error(`Cliente ${id} no encontrado`)
  return toClient(row)
}

export async function createClient(client: Omit<Client, 'id' | 'created_at'>): Promise<Client> {
  const newClient: Client = {
    ...client,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  }
  await appendRow(SHEET, toRow(newClient))
  return newClient
}

export async function updateClient(
  id: string,
  updates: Partial<Omit<Client, 'id' | 'created_at'>>
): Promise<Client> {
  const rows = await getRows(SHEET)
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error(`Cliente ${id} no encontrado`)
  const updated: Client = { ...toClient(row), ...updates }
  await updateRow(SHEET, row._rowIndex, toRow(updated))
  return updated
}

export async function updateClientStatus(id: string, status: ClientStatus): Promise<void> {
  await updateClient(id, { status })
}

export async function getActiveClients(): Promise<Client[]> {
  const clients = await getClients()
  return clients.filter((c) => c.status === 'active')
}
