import { Box, Button, chakra, Input, Stack, Text } from '@chakra-ui/react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMapPin } from 'react-icons/lu'

import { type GeocodedPlace, useGeocode } from '@/hooks/useGeocode'

type Props = {
  /** Label of the address searched around, when known (picked in this page). */
  initialLabel: string
  /** Places near it come first: the default centre of the search. */
  proximity: { lat: number; lng: number } | null
  onPick: (place: GeocodedPlace) => void
}

/** Shortest text worth asking the geocoder about. */
const MIN_LENGTH = 3

/**
 * "Around an address": a field geocoded as one types (debounced), then the matching
 * places as buttons below it. Picking one searches around it; the field keeps its name.
 */
export const AroundAddressInput = ({
  initialLabel,
  proximity,
  onPick,
}: Props) => {
  const { t, i18n } = useTranslation()
  const inputId = useId()
  const listId = useId()
  const [query, setQuery] = useState(initialLabel)
  const [picked, setPicked] = useState(initialLabel)
  const typing = query.trim() !== picked.trim()
  const { places, loading, failed } = useGeocode(typing ? query : '', {
    limit: 5,
    debounceMs: 300,
    minLength: MIN_LENGTH,
    language: i18n?.language,
    proximity,
  })
  const settled = typing && query.trim().length >= MIN_LENGTH && !loading

  return (
    <Stack gap={1.5}>
      <chakra.label htmlFor={inputId} textStyle="sm" fontWeight="bold">
        {t('pooling.search.v2.facets.distance.addressLabel')}
      </chakra.label>
      <Input
        id={inputId}
        type="search"
        autoComplete="street-address"
        size="sm"
        minH="10"
        rounded="lg"
        borderWidth="2px"
        borderColor="border"
        bg="bg.panel"
        placeholder={t('pooling.search.v2.facets.distance.addressPlaceholder')}
        aria-controls={listId}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <Box id={listId} aria-live="polite">
        {settled && failed && (
          <Text textStyle="sm" color="fg.muted">
            {t('pooling.search.v2.facets.distance.addressFailed')}
          </Text>
        )}
        {settled && !failed && places.length === 0 && (
          <Text textStyle="sm" color="fg.muted">
            {t('pooling.search.v2.facets.distance.addressNone')}
          </Text>
        )}
        {typing && places.length > 0 && (
          <Stack
            as="ul"
            gap={0.5}
            listStyleType="none"
            m={0}
            p={0}
            aria-label={t('pooling.search.v2.facets.distance.addressResults')}
          >
            {places.map((place) => (
              <li key={place.id}>
                <Button
                  variant="ghost"
                  size="sm"
                  width="full"
                  minH="10"
                  height="auto"
                  py={1.5}
                  justifyContent="flex-start"
                  textAlign="start"
                  whiteSpace="normal"
                  fontWeight="normal"
                  color="fg"
                  onClick={() => {
                    setQuery(place.label)
                    setPicked(place.label)
                    onPick(place)
                  }}
                >
                  <LuMapPin aria-hidden />
                  {place.label}
                </Button>
              </li>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  )
}
