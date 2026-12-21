import { HStack, Progress, Span, Stack } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { useTranslation } from 'react-i18next'
import { LuInfinity } from 'react-icons/lu'

const shimmer = keyframes`
  0% { background-position: 0% 50%; }
  100% { background-position: 100% 50%; }
`

export type SeatsUsageGaugeProps = {
  usedSeats: number
  /** `null`/`undefined` means unlimited seats. */
  totalSeats?: number | null
}

/** Animated progress gauge showing seat usage against the subscription quota. */
export const SeatsUsageGauge = ({
  usedSeats,
  totalSeats,
}: SeatsUsageGaugeProps) => {
  const { t } = useTranslation()

  // Unlimited seats (a Signature licence for a local authority): a gauge would always look
  // full and "seats used" means nothing, so say how many communities there are instead.
  if (totalSeats == null) {
    return (
      <Stack gap="1">
        <HStack gap="2">
          <Span flex="1" textStyle="sm" fontWeight="medium">
            {t('networks.edit.subscription.seats.unlimitedLabel')}
          </Span>
          <Span color="fg.muted" display="inline-flex">
            <LuInfinity />
          </Span>
        </HStack>
        <Span textStyle="sm" color="fg.muted">
          {t('networks.edit.subscription.seats.unlimitedInfo', {
            count: usedSeats,
          })}
        </Span>
      </Stack>
    )
  }

  const remainingSeats = Math.max(totalSeats - usedSeats, 0)
  const progressMax = Math.max(totalSeats, usedSeats)
  const isOverSeats = usedSeats > totalSeats

  return (
    <Stack gap="3">
      <Progress.Root
        w="full"
        size="xs"
        min={0}
        max={progressMax}
        value={usedSeats}
      >
        <HStack mb="3">
          <Progress.Label mb="2" flex="1">
            {t('networks.edit.subscription.seats.usedLabel')}
          </Progress.Label>
          <HStack color="fg.muted" gap="1">
            <Span color={isOverSeats ? 'red.500' : 'fg'}>{usedSeats}</Span>
            <Span>/</Span>
            <Span>{totalSeats}</Span>
          </HStack>
        </HStack>
        <Progress.Track>
          <Progress.Range
            bg="transparent"
            bgImage="linear-gradient(90deg, #D946EF 0%, #EC4899 100%)"
            backgroundSize="200% 200%"
            animation={`${shimmer} 3s ease-in-out infinite`}
          />
        </Progress.Track>
      </Progress.Root>
      <HStack textStyle="sm" color="fg.muted">
        <Span>
          {t('networks.edit.subscription.seats.remainingInfo', {
            count: remainingSeats,
          })}
        </Span>
      </HStack>
    </Stack>
  )
}
