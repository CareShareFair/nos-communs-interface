/**
 * Writes a field keeps back from the form for a moment (e.g. the debounced
 * variant stock grid), keyed by the form's `control`. The form flushes them
 * before it reads its values to save or to persist a draft.
 */
const pendingWrites = new WeakMap<object, Set<() => void>>()

/** Registers a flush; returns its unregistration. */
export function registerPendingWrite(
  control: object,
  flush: () => void
): () => void {
  let flushes = pendingWrites.get(control)
  if (!flushes) {
    flushes = new Set()
    pendingWrites.set(control, flushes)
  }
  flushes.add(flush)
  return () => {
    flushes.delete(flush)
  }
}

/** Runs every pending write of the form now. */
export function flushPendingWrites(control: object): void {
  for (const flush of pendingWrites.get(control) ?? []) flush()
}
