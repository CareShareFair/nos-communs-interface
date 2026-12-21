/**
 * A list grouped by a multi-valued field shows a record once per group: the table tells its rows
 * apart by a row key, while the selection holds records. Checking a record in one group checks
 * it in every group, and the selection counts each record once.
 */

export interface KeyedRow {
  readonly rowKey: string
  readonly id: string
}

/** The table's selection: every displayed row whose record is selected. */
export function toRowKeySelection(
  rows: readonly KeyedRow[],
  byId: Readonly<Record<string, boolean>>
): Record<string, boolean> {
  return Object.fromEntries(
    rows.filter((row) => byId[row.id]).map((row) => [row.rowKey, true])
  )
}

/**
 * Back to records: a row whose state changed sets its record's; the other rows of the same
 * record follow. Rows left unchanged keep their record as it was.
 */
export function fromRowKeySelection(
  rows: readonly KeyedRow[],
  byId: Readonly<Record<string, boolean>>,
  previous: Readonly<Record<string, boolean>>,
  next: Readonly<Record<string, boolean>>
): Record<string, boolean> {
  const result: Record<string, boolean> = { ...byId }
  for (const row of rows) {
    const was = previous[row.rowKey] === true
    const now = next[row.rowKey] === true
    if (was !== now) result[row.id] = now
  }
  for (const id of Object.keys(result)) if (!result[id]) delete result[id]
  return result
}
