import { create } from 'zustand'

interface MyBookingShowState {
  breakdownExpanded: boolean
  isChatExpanded: boolean
}

interface MyBookingShowActions {
  toggleBreakdown: () => void
  setBreakdownExpanded: (expanded: boolean) => void
  setChatExpanded: (expanded: boolean) => void
}

export const useMyBookingShowStore = create<
  MyBookingShowState & MyBookingShowActions
>()((set) => ({
  breakdownExpanded: false,
  isChatExpanded: false,

  toggleBreakdown: () =>
    set((state) => ({ breakdownExpanded: !state.breakdownExpanded })),

  setBreakdownExpanded: (expanded) => set({ breakdownExpanded: expanded }),

  setChatExpanded: (expanded) => set({ isChatExpanded: expanded }),
}))
