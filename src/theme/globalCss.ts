import { defineGlobalStyles } from '@chakra-ui/react'

export const globalCss = defineGlobalStyles({
  html: {
    color: 'fg',
    bg: 'bg',
    lineHeight: '1.5',
    colorPalette: 'brand',
    // Mobile: prevent rubber-band overscroll past the fixed nav chrome and
    // remove the grey tap flash on touch targets. No effect on desktop.
    overscrollBehaviorY: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  // Respect the user's reduced-motion preference (WCAG 2.3.3). Neutralises all
  // CSS animations/transitions globally — covers Chakra `animation` props
  // (shimmer, pop, confetti keyframes) without touching each component.
  // JS-driven motion (canvas-confetti, driver.js product tour) is guarded
  // separately at its call sites.
  '*, *::before, *::after': {
    '@media (prefers-reduced-motion: reduce)': {
      animationDuration: '0.01ms !important',
      animationIterationCount: '1 !important',
      transitionDuration: '0.01ms !important',
      scrollBehavior: 'auto !important',
    },
  },
  // Nos Communs (audit d'affichage, 17 décembre 2026) : l'image par défaut d'un objet sans
  // photo (le carton) est toujours montrée entière, avec un peu d'air. Recadrée comme une
  // photo, on n'en voyait qu'un morceau de logo (« RT ER », « omr »).
  'img[src*="no-image-placeholder"]': {
    objectFit: 'contain !important',
    padding: '8%',
    boxSizing: 'border-box',
  },
})
