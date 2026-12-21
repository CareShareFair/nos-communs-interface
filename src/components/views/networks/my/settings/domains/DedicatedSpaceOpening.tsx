import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuCheck,
  LuGlobe,
  LuLockKeyhole,
  LuTriangleAlert,
  LuUsers,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'

export type OpeningState = 'preparing' | 'securing' | 'ready' | 'failed'

const ORDER: OpeningState[] = ['preparing', 'securing', 'ready']

/** Long enough to read the sentence, short enough not to feel stuck. */
const REDIRECT_SECONDS = 8

/**
 * How long each step lingers before the next turns green, once the space is actually up.
 *
 * Deliberately theatre, and worth it. Provisioning finishes in one jump — the reconciler
 * observes both certificates and the whole thing is done at once — so an honest render would
 * turn three rows green in the same frame and start counting down. Someone who has waited
 * several minutes for this deserves to see what finished; a wait that ends without showing its
 * ending reads as a glitch, not as a success.
 */
const REVEAL_MS = 700

const STEPS = [
  { key: 'address', icon: LuGlobe },
  { key: 'secure', icon: LuLockKeyhole },
  { key: 'members', icon: LuUsers },
]

/**
 * What someone sees while their dedicated space is being opened.
 *
 * The three rows are not the three states of the domain lifecycle, and the difference is the
 * point: nobody who just bought a space needs to hear "DNS", "reverse proxy" or "certificate".
 * They need to know that their address is being set up, that the padlock is being installed,
 * and that their members will be able to sign in — and which of the three is happening now.
 *
 * It replaces an immediate redirect. That redirect sent people to a host with no certificate
 * yet, where the browser refuses the connection and — HSTS being in force — offers no way
 * through: a security warning as the first thing you ever see of the thing you just bought.
 */
export const DedicatedSpaceOpening = ({
  state,
  reason,
  url,
  onEnter,
}: {
  state: OpeningState
  /** Only shown on failure, and only because a stuck space needs someone to say why. */
  reason?: string | null
  /** Present once the space actually answers. */
  url?: string | null
  onEnter: (url: string) => void
}) => {
  const { t } = useTranslation()
  const failed = state === 'failed'
  const ready = state === 'ready' && Boolean(url)

  // How many rows are green. It follows the real state, except at the end, where it walks the
  // last rows one at a time so the finish is visible. See REVEAL_MS.
  const [revealed, setRevealed] = useState(() =>
    state === 'ready' ? STEPS.length : ORDER.indexOf(state) + 1
  )
  const [countdown, setCountdown] = useState(REDIRECT_SECONDS)

  useEffect(() => {
    const target = failed ? 0 : ORDER.indexOf(state) + 1

    if (revealed >= target) {
      return
    }

    const timer = window.setTimeout(
      () => setRevealed((n) => n + 1),
      // Only the final run is paced; catching up to an earlier state is instant, because that
      // state was reached while nobody was looking at this row.
      state === 'ready' ? REVEAL_MS : 0
    )

    return () => window.clearTimeout(timer)
  }, [state, revealed, failed])

  const allRevealed = revealed >= STEPS.length

  // The door is open, so we walk through it — but only once every row has turned green, and
  // slowly enough to be stopped. Jumping the instant the space came up would be the same
  // startle as the premature redirect this screen exists to remove.
  useEffect(() => {
    if (!ready || !allRevealed || !url) {
      return
    }

    if (countdown <= 0) {
      onEnter(url)

      return
    }

    const timer = window.setTimeout(() => setCountdown((n) => n - 1), 1000)

    return () => window.clearTimeout(timer)
  }, [ready, allRevealed, url, countdown, onEnter])

  return (
    <Stack gap={5} align="center" py={8} px={4} textAlign="center">
      <Box
        w="76px"
        h="76px"
        rounded="2xl"
        bg={failed ? 'red.subtle' : 'brand.subtle'}
        color={failed ? 'red.fg' : 'brand.fg'}
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        {failed ? (
          <LuTriangleAlert size={28} />
        ) : (
          // Communo's own mark, turning. It is a ring, so it spins as if it had been drawn for
          // this — and it says who is doing the work while someone waits on a page that has
          // nothing else to show. It stops once the space is up: a mark still turning next to
          // "your space is ready" would say the opposite of the sentence beside it.
          <Box
            css={
              ready
                ? undefined
                : {
                    '@keyframes communoTurning': {
                      from: { transform: 'rotate(0deg)' },
                      to: { transform: 'rotate(360deg)' },
                    },
                    animation: 'communoTurning 2.4s linear infinite',
                  }
            }
          >
            <img src="/icon.svg" width="46px" height="46px" alt="" />
          </Box>
        )}
      </Box>

      <Stack gap={1.5} maxW="30rem">
        <Text textStyle="xl" fontWeight="bold">
          {t(
            `networks.settings.domains.opening.title.${failed ? 'failed' : state}`
          )}
        </Text>
        <Text color="fg.muted" textStyle="sm">
          {t(
            `networks.settings.domains.opening.lead.${failed ? 'failed' : state}`
          )}
        </Text>
      </Stack>

      <Stack gap={2} w="full" maxW="26rem">
        {STEPS.map(({ key, icon: Icon }, index) => {
          const done = !failed && index < revealed
          const current = !failed && !done && index === revealed

          return (
            <Flex
              key={key}
              align="center"
              gap={3}
              px={4}
              py={3}
              rounded="xl"
              borderWidth="1px"
              borderColor={done ? 'green.muted' : 'border'}
              bg={done ? 'green.subtle' : 'bg.panel'}
              opacity={failed && !done ? 0.5 : 1}
            >
              <Flex
                w="26px"
                h="26px"
                rounded="full"
                align="center"
                justify="center"
                flexShrink={0}
                bg={done ? 'green.solid' : 'bg.subtle'}
                color={done ? 'white' : 'fg.subtle'}
              >
                {done ? <LuCheck size={14} /> : <Icon size={13} />}
              </Flex>
              <Text
                textStyle="sm"
                fontWeight={done || current ? 'semibold' : 'medium'}
                color={done ? 'fg' : 'fg.muted'}
                textAlign="left"
                flex="1"
              >
                {t(`networks.settings.domains.opening.step.${key}`)}
              </Text>
              {current ? <Spinner size="xs" /> : null}
            </Flex>
          )
        })}
      </Stack>

      {failed && reason ? (
        <Text textStyle="xs" color="fg.subtle" maxW="28rem" fontFamily="mono">
          {reason}
        </Text>
      ) : null}

      {ready && allRevealed && url ? (
        <Button size="lg" rounded="full" onClick={() => onEnter(url)}>
          {countdown > 0
            ? t('networks.settings.domains.opening.enterIn', {
                count: countdown,
              })
            : t('networks.settings.domains.opening.enter')}
        </Button>
      ) : null}

      {!failed && !ready ? (
        <Text textStyle="xs" color="fg.subtle" maxW="26rem">
          {t('networks.settings.domains.opening.leaveHint')}
        </Text>
      ) : null}
    </Stack>
  )
}
