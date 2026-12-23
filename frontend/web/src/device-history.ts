import type { Report } from './device-report'

export type SavedReport = { id: string; saved: number; report: Report }

async function access<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve,reject) => {
    const open = indexedDB.open('finspect-device-reports', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('reports', { keyPath: 'id' })
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  try {
    return await new Promise<T>((resolve,reject) => {
      const tx = db.transaction('reports', mode)
      const request = operation(tx.objectStore('reports'))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function deviceHistory(owner: string) {
  const prefix = owner.toLowerCase() + '/'
  const keys = await access('readonly', store => store.getAllKeys(IDBKeyRange.bound(prefix,prefix+'\uffff')))
  return keys.map(String).reverse()
}
export const readSaved = (id: string) => access<SavedReport | undefined>('readonly', s => s.get(id))
export const removeSaved = (id: string) => access('readwrite', s => s.delete(id))
export const writeSaved = (owner: string, report: Report) => {
  const saved = Date.now()
  const id = owner.toLowerCase() + '/' + saved + '/' + crypto.randomUUID()
  return access('readwrite', s => s.add({id,saved,report})).then(() => id)
}
