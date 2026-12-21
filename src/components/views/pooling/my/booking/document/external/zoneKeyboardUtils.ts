export type ZoneKeyCommand =
  | { type: 'nudge'; dx: number; dy: number }
  | { type: 'resize'; dw: number; dh: number }
  | { type: 'remove' }
  | { type: 'escape' }

type KeyLike = Pick<KeyboardEvent, 'key' | 'shiftKey' | 'altKey'>

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** Keyboard map of a placed zone: arrows move it (Shift = 5 %), Alt + arrows resize it. */
export const zoneKeyCommand = (event: KeyLike): ZoneKeyCommand | null => {
  const arrow = ARROWS[event.key]
  if (arrow) {
    const step = event.shiftKey ? 5 : 1
    const [x, y] = arrow
    return event.altKey
      ? { type: 'resize', dw: x * step, dh: y * step }
      : { type: 'nudge', dx: x * step, dy: y * step }
  }
  if (event.key === 'Delete' || event.key === 'Backspace')
    return { type: 'remove' }
  if (event.key === 'Escape') return { type: 'escape' }
  return null
}
