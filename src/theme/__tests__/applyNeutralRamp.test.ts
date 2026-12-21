import { beforeEach, describe, expect, it } from 'vitest'

import { applyNeutralRamp } from '@/theme/applyNeutralRamp'

const sheet = (): HTMLElement | null =>
  document.getElementById('communo-neutral-ramp')

describe('applyNeutralRamp', () => {
  beforeEach(() => {
    sheet()?.remove()
  })

  it('writes both colour modes into one stylesheet', () => {
    applyNeutralRamp('#FFFFFF', '#0F1115')

    const css = sheet()?.textContent ?? ''

    expect(css).toContain(':root:not(.dark),.light{')
    expect(css).toContain('.dark,.dark .chakra-theme:not(.light){')
    expect(css).toContain('--communo-canvas:#ffffff')
    expect(css).toContain('--communo-canvas:#0f1115')
  })

  /**
   * The picker moves on every keystroke, and a second `<style>` per keystroke would leave the
   * head holding a history of every colour on the way to the intended one — the last one winning
   * by accident of document order rather than by decision.
   */
  it('keeps one stylesheet however many times it is called', () => {
    applyNeutralRamp('#FFFFFF', null)
    applyNeutralRamp('#F4F5F7', null)
    applyNeutralRamp('#EEF3F9', null)

    expect(document.querySelectorAll('#communo-neutral-ramp')).toHaveLength(1)
    expect(sheet()?.textContent).toContain('--communo-canvas:#eef3f9')
    expect(sheet()?.textContent).not.toContain('#ffffff')
  })

  /**
   * Removing it is not the same as writing the defaults: the tokens fall back to Communo's own
   * greys on their own, and leaving a copy of them behind would freeze the product at whatever
   * the defaults happened to be on the day somebody cleared the field.
   */
  it('takes the stylesheet away when there is nothing to override', () => {
    applyNeutralRamp('#FFFFFF', '#0F1115')
    expect(sheet()).not.toBeNull()

    applyNeutralRamp(null, null)
    expect(sheet()).toBeNull()
  })

  it('ignores a colour it cannot read rather than writing half a rule', () => {
    applyNeutralRamp('not a colour', undefined)

    expect(sheet()).toBeNull()
  })
})
