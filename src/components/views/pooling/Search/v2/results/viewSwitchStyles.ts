import type { SystemStyleObject } from '@chakra-ui/react'

/** The pressed segment: inverted, in both colour modes. */
const PRESSED: SystemStyleObject = { bg: 'bg.inverted', color: 'fg.inverted' }

/**
 * Hover and pressed styles of one segment of the view switch ("Grid | Map"), as style props.
 *
 * The pressed segment keeps its inverted colours under the pointer: `_hover` and `_pressed`
 * share a specificity, and a hover tint over the inverted text once painted light on light
 * (1.07:1). The other segment answers the pointer with the brand tint every ghost button of the
 * product uses — `bg.muted` was invisible on a dark panel — and keeps the default text colour.
 */
export const segmentInteraction = (
  pressed: boolean
): Pick<SystemStyleObject, '_hover' | '_pressed'> => ({
  _hover: pressed ? PRESSED : { bg: 'brand.subtle', color: 'fg' },
  _pressed: PRESSED,
})
