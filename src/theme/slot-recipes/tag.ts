import { defineSlotRecipe } from '@chakra-ui/react'

/**
 * Chakra's tag leaves its close trigger with the browser's arrow, unlike every other button of
 * the design system (`cursor: button`, the `pointer` of the theme). Set once here so that the
 * `Tag` wrapper and the direct `Tag.CloseTrigger` usages behave alike.
 *
 * Every slot of Chakra's tag anatomy is listed, in its order: the theme merge joins arrays index
 * by index, so a shorter list overwrites the first slots (`['closeTrigger']` alone replaced
 * `root`, which lost its class and its sizing variables).
 */
export const tagSlotRecipe = defineSlotRecipe({
  slots: ['root', 'label', 'closeTrigger', 'startElement', 'endElement'],
  base: {
    closeTrigger: {
      cursor: 'button',
    },
  },
})
