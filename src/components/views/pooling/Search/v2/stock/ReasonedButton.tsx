import { VisuallyHidden } from '@chakra-ui/react'
import { type ComponentProps, useId } from 'react'

import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'

type Props = ComponentProps<typeof Button> & {
  /** Why the action cannot be taken; null when it can. */
  reason: string | null
}

/**
 * A button that, when it cannot act, stays visible and focusable (`aria-disabled`, not
 * `disabled`) with its reason in a tooltip, and in the page for screen readers while the
 * tooltip is closed (see `BlockedStatusActionButton`).
 */
export const ReasonedButton = ({ reason, onClick, ...props }: Props) => {
  const reasonId = useId()
  if (!reason) {
    return <Button onClick={onClick} {...props} />
  }

  return (
    <>
      <Tooltip content={reason} showArrow openDelay={100}>
        <Button
          {...props}
          aria-disabled="true"
          aria-describedby={reasonId}
          opacity={0.5}
          cursor="not-allowed"
          onClick={(event) => event.preventDefault()}
        />
      </Tooltip>
      <VisuallyHidden id={reasonId}>{reason}</VisuallyHidden>
    </>
  )
}
