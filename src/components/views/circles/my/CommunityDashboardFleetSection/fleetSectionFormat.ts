/** Short maintenance due dates for list (DD/MM, local timezone). */
export function formatMaintenanceListDayMonth(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '—'
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    return `${dd}/${mm}`
  } catch {
    return '—'
  }
}
