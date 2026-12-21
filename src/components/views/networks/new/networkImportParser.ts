const REQUIRED_HEADER = 'slug'

export type NetworkImportParseResult =
  | { ok: true; slugs: string[] }
  | { ok: false; errorKey: string }

function normalizeHeader(cell: unknown): string {
  return String(cell ?? '')
    .trim()
    .toLowerCase()
}

/**
 * Parses the first sheet rows from xlsx/csv (header row + data). Exported for unit tests.
 */
export function parseNetworkCommunityImportRows(
  rows: unknown[][]
): NetworkImportParseResult {
  if (!rows.length) {
    return {
      ok: false,
      errorKey: 'networks.wizard.composition.import.errors.invalidFile',
    }
  }
  const headerRow = rows[0] as unknown[]
  const slugColIndex = headerRow.findIndex(
    (h) => normalizeHeader(h) === REQUIRED_HEADER
  )
  if (slugColIndex < 0) {
    return {
      ok: false,
      errorKey: 'networks.wizard.composition.import.errors.missingSlugColumn',
    }
  }
  const slugs: string[] = []
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] as unknown[]
    const raw = row?.[slugColIndex]
    const slug = String(raw ?? '')
      .trim()
      .toLowerCase()
    if (slug !== '') {
      slugs.push(slug)
    }
  }
  if (slugs.length === 0) {
    return {
      ok: false,
      errorKey: 'networks.wizard.composition.import.errors.noRows',
    }
  }
  return { ok: true, slugs: [...new Set(slugs)] }
}

export function parseNetworkCommunityImportFile(
  file: File
): Promise<NetworkImportParseResult> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const data = e.target?.result
        if (data == null) {
          resolve({
            ok: false,
            errorKey: 'networks.wizard.composition.import.errors.invalidFile',
          })
          return
        }
        // Loaded lazily so SheetJS (~1 MB) is fetched only when a file is imported.
        const xlsx = await import('xlsx')
        const workbook = xlsx.read(data, { type: 'binary' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        if (!sheet) {
          resolve({
            ok: false,
            errorKey: 'networks.wizard.composition.import.errors.invalidFile',
          })
          return
        }
        const rows = xlsx.utils.sheet_to_json<(string | number | null)[]>(
          sheet,
          {
            header: 1,
            raw: false,
            defval: '',
          }
        ) as unknown[][]
        resolve(parseNetworkCommunityImportRows(rows))
      } catch {
        resolve({
          ok: false,
          errorKey: 'networks.wizard.composition.import.errors.invalidFile',
        })
      }
    }
    reader.onerror = () =>
      resolve({
        ok: false,
        errorKey: 'networks.wizard.composition.import.errors.invalidFile',
      })
    reader.readAsBinaryString(file)
  })
}
