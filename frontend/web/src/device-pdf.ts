import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl
export async function pdfTable(data: Uint8Array) {
  const task = getDocument({ data, useSystemFonts: false, useWorkerFetch: false, stopAtErrors: true })
  const timeout = window.setTimeout(() => { void task.destroy() }, 15000)
  try {
    const doc = await task.promise
    if (doc.numPages > 10) throw new Error('page limit')
    const rows: string[][] = []
    let chars = 0
    let positions: number[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const text = await page.getTextContent()
      const lines = new Map<number, { x: number; str: string }[]>()
      for (const item of text.items) {
        if (!('str' in item) || !item.str.trim()) continue
        chars += item.str.length
        if (chars > 250000) throw new Error('text limit')
        const y = Math.round(item.transform[5])
        const line = lines.get(y) ?? []
        line.push({ x: item.transform[4], str: item.str.trim() })
        lines.set(y, line)
      }
      for (const [,line] of [...lines].sort(([a],[b]) => b-a)) {
        const items = line.sort((a,b) => a.x-b.x).map(t => t.str)
        const joined = items.join(' ')
        if (joined.includes('|')) rows.push(joined.split('|'))
        else if (items.some(s => /^(date|posted|transaction date|trans date)$/i.test(s))) {
          positions = line.map(t => t.x)
          rows.push(items)
        } else if (positions.length) {
          const cells = positions.map(() => '')
          for (const item of line) {
            const index = positions.reduce((best,x,i) => Math.abs(x-item.x) < Math.abs(positions[best]-item.x) ? i : best, 0)
            cells[index] = (cells[index] + ' ' + item.str).trim()
          }
          rows.push(cells)
        }
      }
      page.cleanup()
    }
    return rows
  } catch { throw new Error('Use an unlocked text PDF of up to 10 pages with a transaction table, or export a CSV. Scans require OCR and cannot be read here.') }
  finally { clearTimeout(timeout); await task.destroy() }
}
