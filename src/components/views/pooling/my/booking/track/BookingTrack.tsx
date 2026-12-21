import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'

import { bookingTrackSteps, type TrackStepState } from './bookingTrackSteps'

type Props = {
  booking: Parameters<typeof bookingTrackSteps>[0]
  side: 'owner' | 'applicant'
}

const DOT: Record<TrackStepState, { bg: string; border: string }> = {
  done: { bg: 'brand.400', border: 'brand.400' },
  current: { bg: 'transparent', border: 'brand.400' },
  late: { bg: 'transparent', border: 'red.500' },
  upcoming: { bg: 'transparent', border: 'border.emphasized' },
  off: { bg: 'transparent', border: 'border.muted' },
}

/** "Suivi": the steps of a booking, from the request to the return, as a vertical track. */
export const BookingTrack = ({ booking, side }: Props) => {
  const { t, i18n } = useTranslation()
  const steps = bookingTrackSteps(booking, side)
  const format = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })

  return (
    <Box>
      <Heading as="h3" size="sm" mb={3}>
        {t('pooling.booking.track.title')}
      </Heading>
      <Stack as="ol" gap={0} listStyleType="none" m={0} p={0}>
        {steps.map((step, i) => {
          const dot = DOT[step.state]
          const last = i === steps.length - 1
          return (
            <Box as="li" key={step.key} display="flex" gap={3}>
              <Box
                display="flex"
                flexDirection="column"
                alignItems="center"
                flexShrink={0}
                aria-hidden
              >
                <Box
                  w={4}
                  h={4}
                  mt={0.5}
                  borderRadius="full"
                  borderWidth="2px"
                  borderColor={dot.border}
                  bg={dot.bg}
                  color="gray.900"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  fontSize="10px"
                >
                  {step.state === 'done' ? <LuCheck /> : null}
                </Box>
                {last ? null : (
                  <Box
                    w="2px"
                    flex={1}
                    minH={6}
                    bg={step.state === 'done' ? 'brand.400' : 'border.muted'}
                  />
                )}
              </Box>
              <Box pb={last ? 0 : 3}>
                <Text
                  fontSize="sm"
                  fontWeight={step.state === 'current' ? 'semibold' : 'medium'}
                  color={
                    step.state === 'off' || step.state === 'upcoming'
                      ? 'fg.muted'
                      : step.state === 'late'
                        ? 'red.fg'
                        : 'fg'
                  }
                >
                  {t(`pooling.booking.track.step.${step.key}`)}
                  <Box as="span" srOnly>
                    {` (${t(`pooling.booking.track.state.${step.state}`)})`}
                  </Box>
                </Text>
                {step.state !== 'off' && step.date ? (
                  <Text fontSize="xs" color="fg.muted">
                    {format.format(new Date(step.date))}
                    {step.state === 'late'
                      ? ` · ${t('pooling.booking.track.late')}`
                      : ''}
                  </Text>
                ) : null}
              </Box>
            </Box>
          )
        })}
      </Stack>
    </Box>
  )
}
