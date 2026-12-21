import {
  Combobox,
  Flex,
  IconButton,
  mergeRefs,
  Spinner,
  useBreakpointValue,
} from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { FC, FormEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaSearch, FaTimes } from 'react-icons/fa'

import { useColorModeValue } from '@/components/ui/color-mode'
import { InputGroup } from '@/components/ui/input-group'
import { useSearch } from '@/contexts/Circles/SearchContext'

import { SuggestionsPanel } from './search/SuggestionsPanel'
import { useNavSuggestions } from './search/useNavSuggestions'

type SearchBarProps = {
  onFocus?: () => void
  onBlur?: () => void
  inputRef?: React.Ref<HTMLInputElement>
}

/**
 * The nav search field: a combobox proposing, while one types, categories (which become a
 * filter), materials (quick preview), my communities and networks (which become a scope),
 * and always the free-text search of what is typed; an empty field proposes the recent and
 * saved searches (see `useNavSuggestions`). Enter without a highlighted row submits the
 * form, like before. On a phone the list takes the whole screen under the header.
 */
export const SearchBar: FC<SearchBarProps> = ({
  onFocus,
  onBlur,
  inputRef,
}) => {
  const { searchTerms, currentSearch, handleSubmit, resetSearchTerms } =
    useSearch()
  const { t } = useTranslation()
  const fullScreen = useBreakpointValue({ base: true, md: false }) ?? false

  // What the user is typing; it follows the URL whenever the displayed search changes
  // (new submission, Back/Forward, shared link, leaving the search page).
  const [draft, setDraft] = useState(searchTerms)
  const [syncedTerms, setSyncedTerms] = useState(searchTerms)
  if (syncedTerms !== searchTerms) {
    setSyncedTerms(searchTerms)
    setDraft(searchTerms)
  }

  const [isFocused, setIsFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const ownInputRef = useRef<HTMLInputElement>(null)

  const suggestions = useNavSuggestions({
    draft,
    focused: isFocused,
    currentSearch,
  })

  const close = () => {
    setOpen(false)
    ownInputRef.current?.blur()
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // The combobox reports typing asynchronously: the field itself holds the latest text.
    const terms = ownInputRef.current?.value ?? draft
    suggestions.rememberSubmission(terms)
    setOpen(false)
    handleSubmit(terms)
  }

  const handleReset = () => {
    setDraft('')
    resetSearchTerms()
  }

  return (
    <Flex width="100%" px={{ base: 0, md: 3 }}>
      {/* Width is fluid (100% of the container) so it never overflows narrow
          mobile viewports; `maxWidth` animates the desktop collapse/expand. */}
      <motion.div
        initial={{ maxWidth: '300px' }}
        animate={{ maxWidth: isFocused ? '100%' : '300px' }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        style={{ overflow: 'hidden', width: '100%' }}
      >
        <form onSubmit={handleSearch}>
          <Combobox.Root
            collection={suggestions.collection}
            inputValue={draft}
            onInputValueChange={(details) => setDraft(details.inputValue)}
            value={[]}
            onSelect={(details) => {
              setOpen(false)
              const next = suggestions.pick(details.itemValue)
              if (next !== null) {
                setDraft(next)
              }
            }}
            open={suggestions.enabled && open && suggestions.items.length > 0}
            onOpenChange={(details) => setOpen(details.open)}
            openOnClick
            allowCustomValue
            selectionBehavior="preserve"
            positioning={{ placement: 'bottom-start', sameWidth: true }}
            width="99%"
          >
            <Combobox.Control>
              <InputGroup
                w="100%"
                endElement={
                  <Flex height="100%" alignItems="center" gap={1}>
                    {suggestions.loading && (
                      <Spinner size="xs" color="fg.muted" />
                    )}
                    {draft && (
                      <IconButton
                        aria-label="Reset"
                        variant="ghost"
                        size="sm"
                        onClick={handleReset}
                      >
                        <FaTimes />
                      </IconButton>
                    )}
                    <IconButton
                      aria-label="Search"
                      type="submit"
                      size="sm"
                      rounded="full"
                    >
                      <FaSearch />
                    </IconButton>
                  </Flex>
                }
              >
                <Combobox.Input
                  aria-label={t('pooling.index.search.placeholder')}
                  placeholder={t('pooling.index.search.placeholder')}
                  h="12"
                  w="100%"
                  bg={useColorModeValue('white', 'gray.700')}
                  rounded="full"
                  color={useColorModeValue('gray.700', 'white')}
                  ref={mergeRefs(ownInputRef, inputRef)}
                  name="searchTerms"
                  onFocus={() => {
                    onFocus?.()
                    setIsFocused(true)
                  }}
                  onBlur={() => {
                    onBlur?.()
                    setIsFocused(false)
                  }}
                />
              </InputGroup>
            </Combobox.Control>
            {suggestions.enabled && (
              <SuggestionsPanel
                items={suggestions.items}
                grouped={suggestions.grouped}
                fullScreen={fullScreen}
                onClose={close}
              />
            )}
          </Combobox.Root>
        </form>
      </motion.div>
    </Flex>
  )
}
