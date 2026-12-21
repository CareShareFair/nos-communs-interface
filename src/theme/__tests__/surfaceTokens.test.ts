import { describe, expect, it } from 'vitest'

import { system } from '@/theme'
import { NEUTRAL_STEPS } from '@/theme/neutralRamp'

/**
 * That the tokens actually read the variables the server writes.
 *
 * Nothing else checks this. A misspelled custom property compiles, renders, and falls back to the
 * shipped grey forever — the feature would simply do nothing on a dedicated space, which is
 * exactly the shape of bug that reaches production because every screenshot looks right.
 */
describe('the neutral tokens', () => {
  it('reads each grey through its own variable, with the shipped shade as the fallback', () => {
    for (const step of NEUTRAL_STEPS) {
      expect(system.token(`colors.gray.${step}`)).toMatch(
        new RegExp(`^var\\(--communo-neutral-${step}, #[0-9a-f]{6}\\)$`, 'i')
      )
    }
  })

  it('names the surfaces the chrome paints with', () => {
    // Semantic tokens compile to a variable of their own, so the assertion is that they exist at
    // all: a token that does not resolves to an empty string and paints nothing.
    for (const token of [
      'colors.bg.canvas',
      'colors.bg.panel',
      'colors.bg.header',
      'colors.border.header',
    ]) {
      expect(system.token(token)).toMatch(/^var\(--chakra-colors-[a-z-]+\)$/)
    }
  })
})
