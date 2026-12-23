// Separador ";" para Excel en español. El apóstrofo evita que una celda se ejecute como fórmula.
export const csv = (rows: (string | number | null)[][]) => rows.map(r => r.map(v => {
  const s = String(v ?? '')
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`
}).join(';')).join('\r\n')

export function download(name: string, rows: (string | number | null)[][]) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv(rows)], { type: 'text/csv;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
