import { describe, expect, it } from 'vitest'

import { system } from '@/theme'

/**
 * The close trigger of a tag is a button and has to look like one: Chakra's own recipe gives it
 * no cursor, so the "×" of a filter chip used to show the arrow of plain text.
 */
describe('the tag recipe', () => {
  it('gives the close trigger the cursor of a button', () => {
    const recipe = system.getSlotRecipe('tag')

    expect(recipe.base.closeTrigger.cursor).toBe('button')
    expect(system.token('cursor.button')).toBe('pointer')
  })

  it('keeps the rest of the recipe', () => {
    const recipe = system.getSlotRecipe('tag')

    // The merge replaces the `slots` array: a slot left out loses its styles (and its class).
    expect(recipe.slots).toEqual(
      expect.arrayContaining([
        'root',
        'label',
        'closeTrigger',
        'startElement',
        'endElement',
      ])
    )
    expect(recipe.base.root.display).toBe('inline-flex')
    expect(recipe.base.closeTrigger.focusVisibleRing).toBe('inside')
  })
})
