// CSV 导出工具(无需依赖)
export function exportToCsv(filename, rows) {
  if (!rows || !rows.length) return
  const headers = Object.keys(rows[0])
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      headers.map((h) => {
        const v = row[h]
        if (v === null || v === undefined) return ''
        const s = String(v).replace(/"/g, '""')
        return /[,\n"]/.test(s) ? '"' + s + '"' : s
      }).join(',')
    )
  ].join('\n')
  // BOM for Excel UTF-8
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename + '.csv'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
