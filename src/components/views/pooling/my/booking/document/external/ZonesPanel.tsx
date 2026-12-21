import { Badge, Box, HStack, Stack, Text } from '@chakra-ui/react'
import type React from 'react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import {
  type PartyKey,
  type ZoneId,
  zoneLabel,
  zoneParty,
  type Zones,
} from './signatureZonesUtils'
import { zoneTone } from './zoneTones'

type Props = {
  required: ZoneId[]
  zones: Zones
  active: ZoneId | null
  /** Who signs each side (community signatory, borrower), shown under the zone. */
  partyNames?: Partial<Record<PartyKey, string>>
  onSelect: (id: ZoneId) => void
  onGoToPage: (page: number) => void
  onRemove: (id: ZoneId) => void
}

const KEY = 'pooling.booking.externalDocument.zones.panel'
const NEXT_KEYS: Record<string, 1 | -1> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
}

/** The zones to place, as a radio group: the checked one is what the next page click places. */
export const ZonesPanel = ({
  required,
  zones,
  active,
  partyNames,
  onSelect,
  onGoToPage,
  onRemove,
}: Props) => {
  const { t } = useTranslation()
  const groupRef = useRef<HTMLDivElement>(null)
  // Roving tab stop: the checked radio, or the first one when none is.
  const tabStop = active && required.includes(active) ? active : required[0]

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const step = NEXT_KEYS[event.key]
    if (!step) return
    event.preventDefault()
    const next = (index + step + required.length) % required.length
    onSelect(required[next])
    groupRef.current
      ?.querySelector<HTMLElement>(`[data-zone-radio="${required[next]}"]`)
      ?.focus()
  }

  return (
    <Stack
      ref={groupRef}
      role="radiogroup"
      aria-label={t(`${KEY}.label`)}
      gap={2}
    >
      {required.map((id, index) => {
        const rect = zones[id]
        const zone = zoneLabel(id, t)
        const checked = active === id
        const tone = zoneTone(id)
        return (
          <Box
            key={id}
            colorPalette={tone.palette}
            borderWidth="1px"
            borderColor={checked ? tone.panelInk : 'border'}
            borderRadius="md"
            bg={checked ? 'colorPalette.subtle' : undefined}
          >
            <Box
              as="button"
              role="radio"
              aria-checked={checked}
              tabIndex={id === tabStop ? 0 : -1}
              data-zone-radio={id}
              display="flex"
              w="full"
              gap={2}
              alignItems="flex-start"
              textAlign="start"
              p={2}
              cursor="pointer"
              borderRadius="md"
              _focusVisible={{
                outline: '2px solid',
                outlineColor: tone.panelInk,
              }}
              onClick={() => onSelect(id)}
              onKeyDown={(event: React.KeyboardEvent) =>
                onKeyDown(event, index)
              }
            >
              {/* The zone's swatch, ticked when checked: not told by its colour alone. */}
              <Box
                aria-hidden
                mt={0.5}
                boxSize={4}
                flexShrink={0}
                display="flex"
                alignItems="center"
                justifyContent="center"
                borderRadius="sm"
                borderWidth="2px"
                borderColor={tone.panelInk}
                bg={checked ? tone.panelInk : 'colorPalette.solid/20'}
                color="bg.panel"
                fontSize="2xs"
              >
                {checked ? (
                  <LuCheck data-testid="zone-radio-check" strokeWidth={3} />
                ) : null}
              </Box>
              <Stack gap={0} flex="1" minW={0}>
                <Text fontSize="sm" fontWeight="medium">
                  {zone}
                </Text>
                {partyNames?.[zoneParty(id)] ? (
                  <Text fontSize="xs" color="fg.muted" truncate>
                    {partyNames[zoneParty(id)]}
                  </Text>
                ) : null}
              </Stack>
              <Badge
                size="sm"
                variant={rect ? 'solid' : 'outline'}
                flexShrink={0}
              >
                {rect
                  ? t(`${KEY}.onPage`, { page: rect.page })
                  : t(`${KEY}.toPlace`)}
              </Badge>
            </Box>
            {rect ? (
              <HStack gap={1} px={2} pb={2} justify="flex-end">
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={t(`${KEY}.goToZone`, { zone })}
                  onClick={() => onGoToPage(rect.page)}
                >
                  {t(`${KEY}.goTo`)}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  colorPalette="red"
                  aria-label={t(`${KEY}.removeZone`, { zone })}
                  onClick={() => {
                    onRemove(id)
                    // The button disappears with the zone: keep the focus on its radio.
                    groupRef.current
                      ?.querySelector<HTMLElement>(`[data-zone-radio="${id}"]`)
                      ?.focus()
                  }}
                >
                  {t(`${KEY}.remove`)}
                </Button>
              </HStack>
            ) : null}
          </Box>
        )
      })}
    </Stack>
  )
}
