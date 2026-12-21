import {
  chakra,
  HStack,
  NativeSelect,
  Slider,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import {
  AROUND_MAP,
  effectiveAround,
  parseAround,
  pointAround,
} from '../geoArgs'
import type { SearchCenter } from '../searchFacets'
import type { SearchState } from '../searchParams'
import type { SearchGeo } from '../useSearchGeo'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { AroundAddressInput } from './AroundAddressInput'
import {
  AROUND_ADDRESS,
  type AroundOption,
  aroundOptions,
  aroundPatch,
  hasOrigin,
  RADIUS_MAX_KM,
  RADIUS_MIN_KM,
  selectedAround,
  sliderRadius,
} from './distanceFacet'
import { useFacetHeading } from './FacetSectionContext'

export type DistanceFacetGeo = Pick<
  SearchGeo,
  'origins' | 'searchArea' | 'visibleArea' | 'hasViewport'
> & {
  /** Where the API measured from: the address field looks around it first. */
  center: SearchCenter | null
}

type Props = {
  state: Pick<SearchState, 'around' | 'radius' | 'bbox'>
  updateSearch: UpdateSearch
  geo: DistanceFacetGeo
}

/** Holding an arrow key moves the slider a step at a time: one search once it rests. */
const COMMIT_DELAY_MS = 300
const KEY = 'pooling.search.v2.facets.distance'

/**
 * "Distance": a 1-30 km radius (`radius=`, none = any distance) around an origin — the seat of
 * the circle searched for, my position, an address (geocoded, `useGeocode`) or the visible area of the
 * map, which then bounds the results instead of the radius. Without any origin (no seat, no
 * address of mine) the radius is hidden and the user is invited to fill in their address.
 */
export const DistanceFacet = ({ state, updateSearch, geo }: Props) => {
  const { t } = useTranslation()
  const { headingId, heading } = useFacetHeading(t(`${KEY}.label`))
  const selectId = useId()
  const { origins } = geo
  // A map area without its bbox is the default origin (the page drops it from the URL).
  const aroundParam = effectiveAround(state)
  const around = parseAround(aroundParam)
  const options = aroundOptions(origins, aroundParam)
  const selected = selectedAround(aroundParam, origins)
  const [addressOpen, setAddressOpen] = useState(selected === AROUND_ADDRESS)
  const [addressLabel, setAddressLabel] = useState('')
  const [draft, setDraft] = useState(sliderRadius(state.radius))
  // The value the slider last moved to: its change-end event may still carry the previous one.
  const draftRef = useRef(draft)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => setDraft(sliderRadius(state.radius)), [state.radius])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (selected !== AROUND_ADDRESS && selected !== '') {
      setAddressOpen(false)
    }
  }, [selected])

  const commitRadius = (radius: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (radius !== state.radius) {
        updateSearch({ radius })
      }
    }, COMMIT_DELAY_MS)
  }

  const onAroundChange = (value: string) => {
    if (value === AROUND_ADDRESS) {
      setAddressOpen(true)
      return
    }
    setAddressOpen(false)
    if (value === AROUND_MAP) {
      const area = geo.visibleArea()
      if (area) {
        geo.searchArea(area)
      }
      return
    }
    const patch = aroundPatch(value, state, origins)
    if (patch) {
      updateSearch(patch)
    }
  }

  const optionLabel = (option: AroundOption) =>
    option.kind === 'circle'
      ? t(`${KEY}.circle`, { name: option.name })
      : t(`${KEY}.${option.kind}`)

  const originKnown = hasOrigin(aroundParam, origins)
  const inMapArea = around?.kind === 'map'
  const radiusShown = originKnown && !inMapArea
  const showAddress = addressOpen || selected === AROUND_ADDRESS
  const pointLabel =
    around?.kind === 'point'
      ? t(`${KEY}.point`, {
          // Not `lng`: i18next reads it as the language of the string.
          latitude: around.lat,
          longitude: around.lng,
        })
      : ''

  return (
    <Stack as="section" gap={2.5} aria-labelledby={headingId}>
      <HStack
        justify={heading ? 'space-between' : 'flex-end'}
        gap={2}
        display={heading || radiusShown ? 'flex' : 'none'}
      >
        {heading}
        {radiusShown && (
          <Text as="span" fontWeight="bold" textStyle="sm" aria-hidden>
            {state.radius === null
              ? t(`${KEY}.any`)
              : t(`${KEY}.km`, { radius: state.radius })}
          </Text>
        )}
      </HStack>

      {!originKnown && (
        <Text textStyle="sm" color="fg.muted">
          {t(`${KEY}.noPosition`)}{' '}
          <Link
            to={UserRoutes.MyProfile}
            style={{ textDecoration: 'underline', fontWeight: 700 }}
          >
            {t(`${KEY}.noPositionLink`)}
          </Link>
        </Text>
      )}

      {radiusShown && (
        <Slider.Root
          min={RADIUS_MIN_KM}
          max={RADIUS_MAX_KM}
          step={1}
          value={[draft]}
          colorPalette="brand"
          thumbAlignment="center"
          aria-label={[t(`${KEY}.radiusLabel`)]}
          getAriaValueText={({ value }) =>
            state.radius === null && value === RADIUS_MAX_KM
              ? t(`${KEY}.any`)
              : t(`${KEY}.km`, { radius: value })
          }
          onValueChange={({ value }) => {
            draftRef.current = value[0]
            setDraft(value[0])
          }}
          onValueChangeEnd={() => commitRadius(draftRef.current)}
        >
          <Slider.Control minH="11">
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumbs />
          </Slider.Control>
        </Slider.Root>
      )}
      {inMapArea && (
        <Text textStyle="sm" color="fg.muted">
          {t(`${KEY}.mapHint`)}
        </Text>
      )}

      <Stack gap={1}>
        <chakra.label htmlFor={selectId} textStyle="sm" color="fg.muted">
          {t(`${KEY}.around`)}
        </chakra.label>
        <NativeSelect.Root size="sm">
          <NativeSelect.Field
            id={selectId}
            value={showAddress ? AROUND_ADDRESS : selected}
            onChange={(event) => onAroundChange(event.target.value)}
            minH="10"
            rounded="lg"
            borderWidth="2px"
            borderColor="border"
            bg="bg.panel"
            fontWeight="bold"
          >
            {!originKnown && !showAddress && (
              <option value="" disabled>
                {t(`${KEY}.choose`)}
              </option>
            )}
            {options.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={
                  option.kind === 'map' && !inMapArea && !geo.hasViewport
                }
              >
                {optionLabel(option)}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Stack>

      {showAddress && (
        <AroundAddressInput
          initialLabel={addressLabel || pointLabel}
          proximity={geo.center}
          onPick={(place) => {
            setAddressLabel(place.label)
            updateSearch({
              around: pointAround(place.lat, place.lng),
              ...(inMapArea ? { bbox: null } : {}),
            })
          }}
        />
      )}
    </Stack>
  )
}
