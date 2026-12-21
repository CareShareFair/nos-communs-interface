import { ButtonGroup, IconButton } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuShare2, LuStar } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'

import { SaveSearchDialog } from './SaveSearchDialog'
import { ShareSearchPopover } from './ShareSearchPopover'
import type { SavedSearchDraft } from './useSavedSearchDraft'

type Props = {
  draft: SavedSearchDraft
  /** `compact`: icon buttons for the mobile toolbar row. */
  layout?: 'inline' | 'compact'
}

const SHARE = 'share'

/**
 * "Save" of the results line, a split button: the main action saves the search, its menu
 * offers to share it as a link (the popover then points at the whole split button and gives
 * the focus back to the menu trigger when it closes).
 */
export const SearchActions = ({ draft, layout = 'inline' }: Props) => {
  const { t } = useTranslation()
  const [saving, setSaving] = useState(false)
  const [sharing, setSharing] = useState(false)
  const more = useRef<HTMLButtonElement>(null)
  const compact = layout === 'compact'
  const saveLabel = t('pooling.search.v2.save.button')

  const pill = {
    minH: compact ? '11' : '8',
    variant: 'outline',
    borderWidth: '2px',
    borderColor: 'border',
    bg: 'bg.panel',
    color: 'fg',
    fontWeight: 'bold',
    flexShrink: 0,
  } as const

  return (
    <>
      <ShareSearchPopover
        open={sharing}
        onClose={() => setSharing(false)}
        filterCount={draft.filterCount}
        finalFocusEl={() => more.current}
      >
        <ButtonGroup size="sm" attached flexShrink={0}>
          {compact ? (
            <IconButton
              {...pill}
              minW="11"
              roundedStart="full"
              roundedEnd="none"
              aria-label={saveLabel}
              onClick={() => setSaving(true)}
            >
              <LuStar />
            </IconButton>
          ) : (
            <Button
              {...pill}
              roundedStart="full"
              roundedEnd="none"
              onClick={() => setSaving(true)}
            >
              <LuStar aria-hidden />
              {saveLabel}
            </Button>
          )}
          <MenuRoot
            positioning={{ placement: 'bottom-end' }}
            onSelect={({ value }) => {
              // The menu hands the focus back to its trigger right after (a microtask): the
              // popover opens next, or that focus move would close it at once.
              if (value === SHARE) {
                setTimeout(() => setSharing(true))
              }
            }}
          >
            <MenuTrigger asChild>
              <IconButton
                ref={more}
                {...pill}
                minW={compact ? '9' : '8'}
                px={compact ? 2 : 1.5}
                roundedStart="none"
                roundedEnd="full"
                borderStartWidth="0"
                aria-label={t('pooling.search.v2.save.more')}
              >
                <LuChevronDown />
              </IconButton>
            </MenuTrigger>
            <MenuContent>
              <MenuItem value={SHARE}>
                <LuShare2 aria-hidden />
                {t('pooling.search.v2.share.title')}
              </MenuItem>
            </MenuContent>
          </MenuRoot>
        </ButtonGroup>
      </ShareSearchPopover>
      <SaveSearchDialog
        open={saving}
        onClose={() => setSaving(false)}
        draft={draft}
        source="toolbar"
      />
    </>
  )
}
