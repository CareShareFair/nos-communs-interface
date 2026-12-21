import type { ViewportConfettiOptions } from '@/utils/confetti/viewportConfetti'

const networkCelebrationColors = [
  '#FFFFFF',
  '#FFF9E6',
  '#FFEB3B',
  '#FFD54F',
  '#FFC107',
  '#FFB300',
  '#E8B4F8',
  '#CE93D8',
]

/**
 * Multi-burst confetti when a community accepts joining a network (toast area).
 */
export const networkJoinAcceptedConfettiPreset: ViewportConfettiOptions = {
  particleCount: 42,
  spread: 78,
  startVelocity: 44,
  ticks: 280,
  gravity: 1.02,
  scalar: 1.08,
  colors: networkCelebrationColors,
  followUp: {
    delayMs: 150,
    particleCount: 72,
    angle: 58,
    spread: 62,
    startVelocity: 36,
    colors: networkCelebrationColors,
  },
  followUp2: {
    delayMs: 320,
    particleCount: 55,
    angle: 118,
    spread: 88,
    startVelocity: 32,
    colors: networkCelebrationColors,
  },
}
