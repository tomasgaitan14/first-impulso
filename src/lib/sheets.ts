const SPREADSHEET_ID = import.meta.env.VITE_SPREADSHEET_ID as string
const BASE = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}`

let accessToken: string | null = null
let sheetIdCache: Record<string, number> = {}

export class SheetsAuthError extends Error {
  constructor() {
    super('Token expirado — volvé a iniciar sesión')
  }
}

export function setAccessToken(token: string): void {
  accessToken = token
}

export function clearAccessToken(): void {
  accessToken = null
  sheetIdCache = {}
}

function authHeaders(): Record<string, string> {
  if (!accessToken) throw new SheetsAuthError()
  return { Authorization: `Bearer ${accessToken}` }
}

async function handleResponse(res: Response): Promise<unknown> {
  if (res.status === 401) {
    window.dispatchEvent(new CustomEvent('auth:expired'))
    throw new SheetsAuthError()
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.error?.message ?? `Sheets API error ${res.status}`)
  }
  return res.json()
}

export async function getRows(
  sheet: string
): Promise<Array<Record<string, string> & { _rowIndex: number }>> {
  const res = await fetch(`${BASE}/values/${encodeURIComponent(sheet)}`, {
    headers: authHeaders(),
  })
  const data = (await handleResponse(res)) as { values?: string[][] }
  const rows = data.values ?? []
  if (rows.length < 2) return []
  const [headerRow, ...dataRows] = rows
  return dataRows.map((row, i) => {
    const obj = { _rowIndex: i + 2 } as Record<string, string> & { _rowIndex: number }
    headerRow.forEach((h, j) => {
      obj[h] = row[j] ?? ''
    })
    return obj
  })
}

export async function appendRow(sheet: string, values: string[]): Promise<void> {
  const range = `${sheet}!A1`
  const res = await fetch(
    `${BASE}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [values] }),
    }
  )
  await handleResponse(res)
}

export async function updateRow(sheet: string, rowIndex: number, values: string[]): Promise<void> {
  const range = `${sheet}!A${rowIndex}:Z${rowIndex}`
  const res = await fetch(
    `${BASE}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [values] }),
    }
  )
  await handleResponse(res)
}

async function getSheetId(sheetName: string): Promise<number> {
  if (sheetIdCache[sheetName] !== undefined) return sheetIdCache[sheetName]
  const res = await fetch(`${BASE}?fields=sheets.properties`, { headers: authHeaders() })
  const data = (await handleResponse(res)) as { sheets: { properties: { title: string; sheetId: number } }[] }
  for (const s of data.sheets) {
    sheetIdCache[s.properties.title] = s.properties.sheetId
  }
  if (sheetIdCache[sheetName] === undefined) throw new Error(`Hoja "${sheetName}" no encontrada`)
  return sheetIdCache[sheetName]
}

export async function deleteRow(sheet: string, rowIndex: number): Promise<void> {
  const sheetId = await getSheetId(sheet)
  const res = await fetch(`${BASE}:batchUpdate`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: 'ROWS',
              startIndex: rowIndex - 1,
              endIndex: rowIndex,
            },
          },
        },
      ],
    }),
  })
  await handleResponse(res)
}

const SHEET_HEADERS: Record<string, string[]> = {
  clients: ['id', 'name', 'dni', 'phone', 'join_date', 'birth_date', 'status', 'created_at'],
  payments: ['id', 'client_id', 'plan_type', 'personal_plan_id', 'month', 'year', 'amount', 'payment_method', 'paid_at', 'notes'],
  personal_plans: ['id', 'client_id', 'days_per_week', 'objective', 'price', 'start_date', 'end_date', 'status', 'created_at'],
  settings: ['id', 'monthly_price', 'updated_at'],
}

async function ensureHeaders(sheet: string, headerRow: string[]): Promise<void> {
  const range = `${sheet}!A1:Z1`
  const res = await fetch(`${BASE}/values/${encodeURIComponent(range)}`, { headers: authHeaders() })
  const data = (await handleResponse(res)) as { values?: string[][] }
  if (!data.values || data.values.length === 0) {
    const putRes = await fetch(
      `${BASE}/values/${encodeURIComponent(`${sheet}!A1`)}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [headerRow] }),
      }
    )
    await handleResponse(putRes)
  }
}

export async function initializeSheets(): Promise<void> {
  await Promise.all(
    Object.entries(SHEET_HEADERS).map(([sheet, headers]) => ensureHeaders(sheet, headers))
  )
}
