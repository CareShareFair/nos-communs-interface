import { Box, Button, Stack, Text } from '@chakra-ui/react'
import type { Marker } from 'maplibre-gl'
import React, { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMapPin } from 'react-icons/lu'

import { mapEngine } from '@/config/map/engine'
import { type GeocodedPlace, useGeocode } from '@/hooks/useGeocode'
import { type MapCamera, useMap } from '@/hooks/useMap'

import { SearchInput } from './SearchInput'
import { AddressChangedEvent, AddressSearchProps } from './types'

/** Shortest text worth asking the geocoder about. */
const MIN_LENGTH = 3

/** Where the map opens when nothing is known yet. */
const PARIS: MapCamera = { center: [2.352_221_9, 48.856_614], zoom: 12 }

/**
 * The house number typed at the start of the field ("27", "12 bis", "3B"), when there is one.
 * OpenStreetMap often knows a street without its numbers: the number typed is then kept.
 */
const HOUSE_NUMBER = /^\s*(\d{1,4}\s*(?:bis|ter|quater|[a-d])?)(?=[\s,]|$)/i

export const typedHouseNumber = (typed: string): string => {
  const match = HOUSE_NUMBER.exec(typed)

  return match ? match[1].replace(/\s+/g, ' ').trim() : ''
}

/** Lower case, without accents, punctuation or repeated spaces: "Traverse  Modele," → "traverse modele". */
const comparable = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/**
 * Whether the words typed after the number name the street picked: one starts with the
 * other ("27 traverse mo" or "27 traverse modele exempleville" for "Traverse Modele"). The number
 * is never put on another street.
 */
const typedStreetMatches = (typed: string, street: string) => {
  const rest = comparable(typed.replace(HOUSE_NUMBER, ''))
  const name = comparable(street)

  // While typing, the street may start with what is typed; past its name, only whole words
  // may follow ("Rue de la Gare" is not "rue de la garenne").
  return (
    rest !== '' &&
    name !== '' &&
    (name.startsWith(rest) || rest === name || rest.startsWith(`${name} `))
  )
}

/** The place with the typed number when the place has a street but no number of its own. */
export const withTypedHouseNumber = (
  place: GeocodedPlace,
  typed: string
): GeocodedPlace => {
  const number = typedHouseNumber(typed)
  const street = place.parts?.street ?? ''
  if (
    !number ||
    !street ||
    /^\d/.test(street) ||
    !typedStreetMatches(typed, street) ||
    // A named place (a hall, a shop) is not at the number typed: the number would not show.
    !place.label.startsWith(street)
  ) {
    return place
  }

  return {
    ...place,
    label: `${number} ${place.label}`,
    parts: { ...place.parts!, street: `${number} ${street}` },
  }
}

/**
 * Nos Communs: what a picked place tells the form. The street goes in `address` when the
 * geocoder gives it (the profile keeps the street, the town and the postcode apart),
 * otherwise the whole label.
 */
export const placeToAddressEvent = (
  place: GeocodedPlace
): AddressChangedEvent => ({
  coordinates: { lat: place.lat, lng: place.lng },
  address: place.parts?.street || place.label,
  label: place.label,
  city: place.parts?.city ?? '',
  postalCode: place.parts?.postcode ?? '',
  country: place.parts?.country ?? '',
  countryCode: place.parts?.countryCode ?? '',
})

/** A small map with a marker the person can move to adjust the point. */
const PlaceMap = ({
  point,
  draggable,
  onMarkerMoved,
}: {
  point: { lat: number; lng: number } | null
  /** Only once an address is picked: moving the point alone would empty the address. */
  draggable: boolean
  onMarkerMoved: (point: { lat: number; lng: number }) => void
}) => {
  const { containerRef, map, available } = useMap({
    initialCamera: point ? { center: [point.lng, point.lat], zoom: 15 } : PARIS,
  })
  const markerRef = useRef<Marker | null>(null)
  const onMovedRef = useRef(onMarkerMoved)
  onMovedRef.current = onMarkerMoved

  // The marker belongs to one map: a theme change rebuilds the map, and the marker with it.
  useEffect(() => {
    if (!map) {
      return
    }

    return () => {
      markerRef.current?.remove()
      markerRef.current = null
    }
  }, [map])

  useEffect(() => {
    if (!map || !point) {
      return
    }
    const lngLat: [number, number] = [point.lng, point.lat]
    map.jumpTo({ center: lngLat, zoom: Math.max(map.getZoom(), 15) })
    if (markerRef.current) {
      markerRef.current.setLngLat(lngLat)
    } else {
      const marker = new (mapEngine().gl.Marker)({ draggable })
        .setLngLat(lngLat)
        .addTo(map)
      marker.on('dragend', () => {
        const { lat, lng } = marker.getLngLat()
        onMovedRef.current({ lat, lng })
      })
      markerRef.current = marker
    }
  }, [map, point, draggable])

  useEffect(() => {
    markerRef.current?.setDraggable(draggable)
  }, [draggable])

  if (!available) {
    return null
  }

  return (
    <Box
      ref={containerRef}
      width="full"
      height="300px"
      rounded="xl"
      overflow="clip"
    />
  )
}

/**
 * Nos Communs: an address field that finds the address with the site's own geocoder
 * (`hooks/geocode`, Photon by default) and shows it on the site's map engine, instead of
 * Google Maps, which needs an account key the site does not have. Typing shows the matching
 * places below the field; picking one tells the form. In `map` mode, a map shows the point
 * and its marker can be moved to adjust it (the address stays the one picked).
 */
export const AddressSearch: React.FC<AddressSearchProps> = ({
  onAddressChanged,
  defaultValue,
  placeholder,
  mode = 'map',
  width = '100%',
  onTypingChange,
}) => {
  const { t, i18n } = useTranslation()
  const listId = useId()
  const initialAddress = defaultValue?.address || ''
  const [query, setQuery] = useState(initialAddress)
  const [picked, setPicked] = useState(initialAddress)
  const lastEventRef = useRef<AddressChangedEvent | null>(null)
  const [hasPicked, setHasPicked] = useState(false)
  const initialPoint =
    defaultValue?.latitude && defaultValue?.longitude
      ? {
          lat: Number.parseFloat(defaultValue.latitude),
          lng: Number.parseFloat(defaultValue.longitude),
        }
      : null
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(
    initialPoint && Number.isFinite(initialPoint.lat) ? initialPoint : null
  )

  // The address given from outside (the saved one) replaces what was typed.
  useEffect(() => {
    setQuery(initialAddress)
    setPicked(initialAddress)
  }, [initialAddress])

  const typing = query.trim() !== picked.trim()
  useEffect(() => {
    onTypingChange?.(typing && query.trim() !== '', query.trim() === '')
  }, [typing, query, onTypingChange])
  const { places, loading, failed } = useGeocode(typing ? query : '', {
    limit: 5,
    debounceMs: 300,
    minLength: MIN_LENGTH,
    language: i18n?.language,
    // Rounded to about 1 km: the geocoder never gets the exact home (Confidentialité).
    proximity: point
      ? {
          lat: Math.round(point.lat * 100) / 100,
          lng: Math.round(point.lng * 100) / 100,
        }
      : null,
  })
  const settled = typing && query.trim().length >= MIN_LENGTH && !loading

  const pick = (found: GeocodedPlace) => {
    const place = withTypedHouseNumber(found, query)
    setQuery(place.label)
    setPicked(place.label)
    setPoint({ lat: place.lat, lng: place.lng })
    const event = placeToAddressEvent(place)
    lastEventRef.current = event
    setHasPicked(true)
    onAddressChanged(event)
  }

  const onMarkerMoved = (moved: { lat: number; lng: number }) => {
    if (!lastEventRef.current) {
      return
    }
    setPoint(moved)
    onAddressChanged({ ...lastEventRef.current, coordinates: moved })
  }

  // Enter picks the first place found, never sends the form with the old address.
  const onEnter = () => {
    if (typing && places[0]) {
      pick(places[0])
    }
  }

  return (
    <Stack style={{ width: '100%' }} gap={2}>
      <SearchInput
        value={query}
        onChange={setQuery}
        onEnter={onEnter}
        ariaLabel={placeholder || t('global:typeAnAddress.placeholder')}
        ariaControls={listId}
        placeholder={placeholder || t('global:typeAnAddress.placeholder')}
        width={width}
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
                  type="button"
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
                  onClick={() => pick(place)}
                >
                  <LuMapPin aria-hidden />
                  {withTypedHouseNumber(place, query).label}
                </Button>
              </li>
            ))}
          </Stack>
        )}
      </Box>
      {mode === 'map' && (
        <PlaceMap
          point={point}
          draggable={hasPicked}
          onMarkerMoved={onMarkerMoved}
        />
      )}
    </Stack>
  )
}
