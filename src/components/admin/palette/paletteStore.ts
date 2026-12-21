import { create } from 'zustand'

/** How the palette was opened, sent with `command_palette_opened`. */
export type PaletteSource = 'mod_k' | 'double_shift' | 'button'

interface PaletteState {
  readonly open: boolean
  readonly source: PaletteSource | null
  /** Bumped at each opening, so that the same source twice still counts twice. */
  readonly openings: number
  readonly helpOpen: boolean
  openPalette: (source: PaletteSource) => void
  closePalette: () => void
  openHelp: () => void
  closeHelp: () => void
}

/** The admin command palette and the shortcuts help: one of them at a time. */
export const usePaletteStore = create<PaletteState>()((set) => ({
  open: false,
  source: null,
  openings: 0,
  helpOpen: false,
  openPalette: (source) =>
    set((state) => ({
      open: true,
      source,
      openings: state.openings + 1,
      helpOpen: false,
    })),
  closePalette: () => set({ open: false }),
  openHelp: () => set({ helpOpen: true, open: false }),
  closeHelp: () => set({ helpOpen: false }),
}))
