import { VisuallyHidden } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'

export type BlockedStatusAction = { action: string; reason: string }

/**
 * A transition the workflow currently refuses, kept visible with the reason
 * in a tooltip. The button stays focusable (aria-disabled, not disabled) so
 * keyboard users reach it; the reason is also in the page, hidden, so screen
 * readers get it while the tooltip is closed.
 */
export const BlockedStatusActionButton = ({
  action,
  reason,
}: BlockedStatusAction) => {
  const { t } = useTranslation()
  const reasonId = useId()
  const isConfirm = action === 'confirm' || action === 'accept'
  return (
    <>
      <Tooltip content={reason} showArrow openDelay={100}>
        <Button
          variant="solid"
          colorPalette={isConfirm ? 'yellow' : 'green'}
          size={isConfirm ? 'md' : 'sm'}
          aria-disabled="true"
          aria-describedby={reasonId}
          opacity={0.5}
          cursor="not-allowed"
          onClick={(event) => event.preventDefault()}
        >
          {isConfirm && <LuCheck />}
          {t('pooling.booking.action', { context: action })}
        </Button>
      </Tooltip>
      <VisuallyHidden id={reasonId}>{reason}</VisuallyHidden>
    </>
  )
}
