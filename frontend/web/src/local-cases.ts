import type { VerifiedRecovery } from './recovery-ledger'

export type LocalCase = {
  key: string
  status?: 'REVIEWED' | 'CONFIRMED' | 'LEGITIMATE' | 'UNRESOLVED' | 'DISMISSED' | 'RESOLVED'
  cancellation?: string | null
  refundDue?: string | null
  refundAmount?: string | null
  verifiedRecoveries?: VerifiedRecovery[]
  updatedAt: string
}

const DATABASE = 'finspect-local-cases'
const STORE = 'cases'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'key' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function listLocalCases(): Promise<LocalCase[]> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(STORE, 'readonly').objectStore(STORE).getAll()
      request.onsuccess = () => resolve(request.result as LocalCase[])
      request.onerror = () => reject(request.error)
    })
  } finally {
    database.close()
  }
}

export async function saveLocalCase(value: LocalCase): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite')
      const store = transaction.objectStore(STORE)
      const request = store.get(value.key)
      request.onsuccess = () => {
        store.put({ ...(request.result as LocalCase | undefined), ...value })
      }
      request.onerror = () => reject(request.error)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export async function clearLocalCases(): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const request = database.transaction(STORE, 'readwrite').objectStore(STORE).clear()
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  } finally {
    database.close()
  }
}

export async function findingCaseKey(rule: string, sourceKeys: string[]): Promise<string> {
  const identity = new TextEncoder().encode(JSON.stringify([rule, [...sourceKeys].sort()]))
  const digest = await crypto.subtle.digest('SHA-256', identity)
  return 'finding:' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}
