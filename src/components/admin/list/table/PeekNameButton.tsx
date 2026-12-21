import { chakra } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import { PEEK_TRIGGER_ATTRIBUTE } from '../peek/useListPeek'

/**
 * The name of a row, as its main button: it opens the row's side preview (click, Enter or
 * Space), says whether it is open, and points at the preview's region. The row keys (j/k,
 * Enter) find the rows through it.
 */
export function PeekNameButton({
  id,
  expanded,
  regionId,
  onOpen,
  children,
}: {
  /** The record id the preview opens. */
  id: string
  expanded: boolean
  regionId: string
  onOpen: (id: string, trigger: HTMLElement) => void
  children: ReactNode
}) {
  return (
    <chakra.button
      type="button"
      {...{ [PEEK_TRIGGER_ATTRIBUTE]: id }}
      aria-expanded={expanded}
      aria-controls={expanded ? regionId : undefined}
      onClick={(event) => onOpen(id, event.currentTarget)}
      fontWeight="medium"
      textAlign="left"
      cursor="pointer"
      borderRadius="sm"
      _hover={{ textDecoration: 'underline' }}
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'brand.border',
        outlineOffset: '2px',
      }}
    >
      {children}
    </chakra.button>
  )
}
