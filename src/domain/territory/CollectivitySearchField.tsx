import {
  Badge,
  Box,
  HStack,
  Input,
  Link,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBuilding2, LuCircleCheck, LuSearch } from 'react-icons/lu'

import { Field } from '@/components/ui/field'
import { InputGroup } from '@/components/ui/input-group'

import {
  type CollectivitySearchHit,
  isSiretInput,
  searchCollectivitiesByQuery,
} from './collectivitySearch'
import { formatSiret, normalizeSiret, SIRET_LENGTH } from './siret'
import { TerritoryLookupPreview } from './TerritoryLookupPreview'
import type { TerritoryLookupState } from './territoryLookupState'

const DIRECTORY_URL = 'https://annuaire-entreprises.data.gouv.fr'
const SEARCH_DEBOUNCE_MS = 220

type CollectivitySearchFieldProps = {
  /** The selected SIRET digits, without spaces. */
  value: string
  onChange: (digits: string) => void
  onSelectCollectivity?: (hit: CollectivitySearchHit) => void
  lookup: TerritoryLookupState
  errorText?: React.ReactNode
  required?: boolean
  autoFocus?: boolean
  onDeclareInstead?: () => void
}

/**
 * Unified collectivity picker: accepts either a city/authority name (fast typeahead via
 * recherche-entreprises.api.gouv.fr) OR a 14-digit SIRET directly.
 */
export const CollectivitySearchField = ({
  value,
  onChange,
  onSelectCollectivity,
  lookup,
  errorText,
  required,
  autoFocus,
  onDeclareInstead,
}: CollectivitySearchFieldProps) => {
  const { t } = useTranslation()
  const [queryText, setQueryText] = useState(() =>
    value ? formatSiret(value) : ''
  )
  const [hits, setHits] = useState<CollectivitySearchHit[]>([])
  const [searching, setSearching] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  // Keep input synced when SIRET is set externally (e.g. initial value).
  useEffect(() => {
    if (value && queryText === '') {
      setQueryText(formatSiret(value))
    }
  }, [value, queryText])

  // Close dropdown on outside click.
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  const trimmed = queryText.trim()
  const inSiretMode = isSiretInput(trimmed)

  useEffect(() => {
    if (inSiretMode || trimmed.length < 2) {
      setHits([])
      setSearching(false)
      setDropdownOpen(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setSearching(true)
      void searchCollectivitiesByQuery(trimmed, controller.signal)
        .then((results) => {
          if (controller.signal.aborted) return
          setHits(results)
          setActiveIndex(0)
          setDropdownOpen(true)
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setHits([])
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearching(false)
          }
        })
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed, inSiretMode])

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value
    if (isSiretInput(raw)) {
      const digits = normalizeSiret(raw)
      setQueryText(formatSiret(digits))
      onChange(digits)
      setDropdownOpen(false)
    } else {
      setQueryText(raw)
      if (value) {
        onChange('')
      }
    }
  }

  const handleSelectHit = (hit: CollectivitySearchHit) => {
    setQueryText(formatSiret(hit.siret))
    setDropdownOpen(false)
    setHits([])
    onChange(hit.siret)
    onSelectCollectivity?.(hit)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || hits.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % hits.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (prev - 1 + hits.length) % hits.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const picked = hits[activeIndex]
      if (picked) handleSelectHit(picked)
    } else if (event.key === 'Escape') {
      setDropdownOpen(false)
    }
  }

  const invalidKey = lookup.status === 'invalid'
  const shownError =
    errorText ?? (invalidKey ? t('territory.siret.invalid') : undefined)

  const endElement =
    searching || lookup.status === 'loading' ? (
      <Spinner size="sm" color="fg.muted" />
    ) : lookup.status === 'found' ? (
      <Box color="green.fg">
        <LuCircleCheck aria-hidden />
      </Box>
    ) : lookup.status === 'incomplete' ? (
      <Text
        fontSize="xs"
        color="fg.muted"
        fontVariantNumeric="tabular-nums"
        aria-hidden
      >
        {lookup.digits}/{SIRET_LENGTH}
      </Text>
    ) : (
      <Box color="fg.muted">
        <LuSearch aria-hidden />
      </Box>
    )

  const helper = (
    <>
      {t('territory.search.helper')}{' '}
      <Link
        href={DIRECTORY_URL}
        target="_blank"
        rel="noopener noreferrer"
        colorPalette="blue"
        variant="underline"
      >
        annuaire-entreprises.data.gouv.fr
      </Link>
    </>
  )

  return (
    <Stack gap="2" w="full" ref={containerRef} position="relative">
      <Field
        label={t('territory.search.label')}
        required={required}
        errorText={shownError}
        helperText={shownError ? undefined : helper}
      >
        <InputGroup w="full" endElement={endElement}>
          <Input
            value={queryText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (!inSiretMode && hits.length > 0) {
                setDropdownOpen(true)
              }
            }}
            autoComplete="off"
            spellCheck={false}
            placeholder={t('territory.search.placeholder')}
            autoFocus={autoFocus}
          />
        </InputGroup>
      </Field>

      {dropdownOpen && (
        <Box
          position="absolute"
          top="100%"
          left="0"
          right="0"
          mt="-1"
          zIndex="dropdown"
          bg="bg.panel"
          borderWidth="1px"
          borderColor="border"
          rounded="xl"
          shadow="lg"
          maxH="280px"
          overflowY="auto"
          role="listbox"
        >
          {hits.length === 0 ? (
            <Text px="3.5" py="3" textStyle="sm" color="fg.muted">
              {t('territory.search.noResults')}
            </Text>
          ) : (
            <Stack gap="0">
              {hits.map((hit, idx) => (
                <Box
                  key={hit.siret}
                  role="option"
                  aria-selected={idx === activeIndex}
                  px="3.5"
                  py="2.5"
                  cursor="pointer"
                  bg={idx === activeIndex ? 'bg.subtle' : 'transparent'}
                  _hover={{ bg: 'bg.subtle' }}
                  borderBottomWidth={idx < hits.length - 1 ? '1px' : '0'}
                  borderColor="border"
                  onMouseDown={(event) => {
                    // Prevent input blur before click fires.
                    event.preventDefault()
                    handleSelectHit(hit)
                  }}
                >
                  <HStack justify="space-between" gap="2" align="center">
                    <HStack gap="2" minW="0">
                      <Box color="fg.muted" flexShrink={0}>
                        <LuBuilding2 aria-hidden />
                      </Box>
                      <Text textStyle="sm" fontWeight="semibold" truncate>
                        {hit.name}
                      </Text>
                    </HStack>
                    {hit.levelLabel && (
                      <Badge
                        size="sm"
                        variant="subtle"
                        colorPalette="green"
                        flexShrink={0}
                      >
                        {hit.levelLabel}
                      </Badge>
                    )}
                  </HStack>
                  <HStack
                    justify="space-between"
                    gap="2"
                    mt="0.5"
                    pl="6"
                    textStyle="xs"
                    color="fg.muted"
                  >
                    <Text truncate>
                      {[hit.postalCode, hit.city].filter(Boolean).join(' ') ||
                        hit.address}
                    </Text>
                    <Text fontVariantNumeric="tabular-nums" flexShrink={0}>
                      {formatSiret(hit.siret)}
                    </Text>
                  </HStack>
                </Box>
              ))}
            </Stack>
          )}
        </Box>
      )}

      <Box w="full" aria-live="polite" role="status">
        <TerritoryLookupPreview
          lookup={lookup}
          onDeclareInstead={onDeclareInstead}
        />
      </Box>
    </Stack>
  )
}

