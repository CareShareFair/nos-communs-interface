import { useQuery } from '@apollo/client/react'
import { Box, Input } from '@chakra-ui/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch, LuX } from 'react-icons/lu'

import { InputGroup } from '@/components/ui/input-group'
import {
  BookingScope,
  MyBookingsSuggestionsDocument,
} from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import { useNavigate } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import { type BookingListPick, groupSuggestions } from './bookingListFilters'
import {
  BookingSearchPanel,
  type SearchOption,
  type SearchSection,
} from './BookingSearchPanel'
import {
  BOOKING_SEARCH_SHORTCUTS,
  type BookingSearchShortcut,
} from './bookingSearchShortcuts'

type Props = {
  side: 'owner' | 'applicant'
  scopeVariables: {
    scope: BookingScope
    circleSlugs?: (string | null)[] | null
    slug?: string
  }
  /** The words applied to the list: when they are cleared elsewhere, the box empties too. */
  search: string
  /** Words applied to the list on Enter. */
  onSearch: (words: string) => void
  onPick: (pick: BookingListPick) => void
  /** A ready-made view and period, offered while the box is empty. */
  onShortcut: (shortcut: BookingSearchShortcut) => void
}

const WORDS_OPTION: SearchOption = { type: 'words' }

/**
 * Searches "Mes réservations": shortcuts while empty, suggestions by type (material, people,
 * communities, bookings) as one types, a pick narrowing the list, Enter searching the words. "@"
 * looks for people only.
 */
export const BookingSearchBox = ({
  side,
  scopeVariables,
  search,
  onSearch,
  onPick,
  onShortcut,
}: Props) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { generateContextualPath } = useContextualPath()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const debounced = useDebouncedCallback((value: string) => setTerm(value), 250)

  // Removing the words' chip or clearing everything empties the box as well.
  useEffect(() => {
    if (search.trim() === '') {
      debounced.cancel()
      setText('')
      setTerm('')
      setActive(-1)
    }
  }, [search, debounced])

  const peopleOnly = term.startsWith('@')
  const words = (peopleOnly ? term.slice(1) : term).trim()
  const { data, loading } = useQuery(MyBookingsSuggestionsDocument, {
    variables: { ...scopeVariables, search: words },
    skip: words.length < 2,
    // Cached suggestions show at once, then follow the server: a search that found nothing
    // must not keep saying so once a matching booking exists.
    fetchPolicy: 'cache-and-network',
  })
  const groups = useMemo(() => {
    const all = groupSuggestions(data, side)
    return peopleOnly
      ? { ...all, materials: [], circles: [], bookings: [] }
      : all
  }, [data, side, peopleOnly])

  const sections: SearchSection[] = [
    {
      key: 'materials',
      title: t('pooling.booking.listView.search.materials'),
      options: groups.materials.map((pick) => ({ type: 'pick', pick })),
    },
    {
      key: 'people',
      title: t('pooling.booking.listView.search.people'),
      options: groups.people.map((pick) => ({ type: 'pick', pick })),
    },
    {
      key: 'circles',
      title: t('pooling.booking.listView.search.circles'),
      options: groups.circles.map((pick) => ({ type: 'pick', pick })),
    },
    {
      key: 'bookings',
      title: t('pooling.booking.listView.search.bookings'),
      options: groups.bookings.map((b) => ({ type: 'booking', id: b.id })),
    },
  ].filter((section) => section.options.length > 0) as SearchSection[]
  // An empty box offers the shortcuts; once one types, the suggestions take their place.
  const showShortcuts = open && text.trim() === ''
  const shortcuts: SearchOption[] = BOOKING_SEARCH_SHORTCUTS[side].map(
    (shortcut) => ({ type: 'shortcut', shortcut })
  )
  // Typed words come first: Enter on them searches everything, as with no option picked.
  const flat: SearchOption[] = showShortcuts
    ? shortcuts
    : [WORDS_OPTION, ...sections.flatMap((section) => section.options)]
  const showPanel = showShortcuts || (open && words.length >= 2)

  const choose = (option: SearchOption) => {
    if (option.type === 'words') {
      apply()
      return
    }
    setOpen(false)
    setActive(-1)
    if (option.type === 'shortcut') {
      onShortcut(option.shortcut)
      inputRef.current?.blur()
      return
    }
    if (option.type === 'booking') {
      navigate(
        generateContextualPath('bookingShow', {
          id: extractIdFromIri(option.id),
        })
      )
      return
    }
    setText('')
    setTerm('')
    onPick(option.pick)
  }

  const apply = () => {
    setOpen(false)
    onSearch(peopleOnly ? text.trim().slice(1) : text.trim())
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && flat.length > 0) {
      event.preventDefault()
      setOpen(true)
      setActive((i) => (i + 1) % flat.length)
    } else if (event.key === 'ArrowUp' && flat.length > 0) {
      event.preventDefault()
      setActive((i) => (i <= 0 ? flat.length - 1 : i - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (showPanel && active >= 0 && flat[active]) {
        choose(flat[active])
      } else {
        apply()
      }
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActive(-1)
    }
  }

  const optionId = (index: number) => `${listId}-option-${index}`

  return (
    <Box position="relative" flex="1 1 18rem" minW={0}>
      <InputGroup
        w="full"
        startElement={<LuSearch />}
        endElement={
          text ? (
            <Box
              as="button"
              aria-label={t('pooling.booking.listView.search.clear')}
              onClick={() => {
                setText('')
                setTerm('')
                onSearch('')
                inputRef.current?.focus()
              }}
              pointerEvents="auto"
            >
              <LuX />
            </Box>
          ) : undefined
        }
      >
        <Input
          ref={inputRef}
          value={text}
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          aria-label={t('pooling.booking.listView.search.label')}
          placeholder={t(`pooling.booking.listView.search.placeholder_${side}`)}
          onChange={(event) => {
            setText(event.target.value)
            setOpen(true)
            setActive(-1)
            debounced.run(event.target.value)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
        />
      </InputGroup>
      {showPanel ? (
        <BookingSearchPanel
          listId={listId}
          optionId={optionId}
          active={active}
          flat={flat}
          showShortcuts={showShortcuts}
          sections={sections}
          groups={groups}
          words={words}
          text={text}
          loading={loading}
          onChoose={choose}
        />
      ) : null}
    </Box>
  )
}
