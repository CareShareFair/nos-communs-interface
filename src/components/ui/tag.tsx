import { Tag as ChakraTag } from '@chakra-ui/react'
import * as React from 'react'

export interface TagProps extends ChakraTag.RootProps {
  startElement?: React.ReactNode
  endElement?: React.ReactNode
  onClose?: VoidFunction
  closable?: boolean
  /** Accessible name of the close button (icon-only). */
  closeLabel?: string
  /** Style props of the close button, e.g. to widen its target. */
  closeTriggerProps?: Omit<ChakraTag.CloseTriggerProps, 'onClick'>
}

export const Tag = React.forwardRef<HTMLSpanElement, TagProps>((props, ref) => {
  const {
    startElement,
    endElement,
    onClose,
    closable = !!onClose,
    closeLabel,
    closeTriggerProps,
    children,
    ...rest
  } = props

  return (
    <ChakraTag.Root ref={ref} {...rest}>
      {startElement && (
        <ChakraTag.StartElement>{startElement}</ChakraTag.StartElement>
      )}
      <ChakraTag.Label>{children}</ChakraTag.Label>
      {endElement && <ChakraTag.EndElement>{endElement}</ChakraTag.EndElement>}
      {closable && (
        <ChakraTag.EndElement>
          {/*
           * Named like the close triggers of Chakra's Ark-based components (Dialog, Popover…),
           * which the Tag is not: a parent can find it (`[data-part="close-trigger"]`) without
           * leaning on a generated class name.
           */}
          <ChakraTag.CloseTrigger
            data-scope="tag"
            data-part="close-trigger"
            {...closeTriggerProps}
            onClick={onClose}
            aria-label={closeLabel}
          />
        </ChakraTag.EndElement>
      )}
    </ChakraTag.Root>
  )
})
