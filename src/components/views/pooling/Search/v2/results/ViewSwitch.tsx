import { Button, HStack, VisuallyHidden } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import { LuLayoutGrid, LuMap } from 'react-icons/lu'

import { SEARCH_VIEWS, type SearchView } from '../searchParams'
import { segmentInteraction } from './viewSwitchStyles'

const ICONS: Record<SearchView, IconType> = {
  grid: LuLayoutGrid,
  map: LuMap,
}

type Props = {
  value: SearchView
  onChange: (view: SearchView) => void
  /** `compact`: the mobile toolbar, beside the filters and the count — icons, named. */
  layout?: 'bar' | 'compact'
}

/**
 * How the results are laid out (`view=`): "Grid | Map", a bordered pill of two toggle buttons
 * (`aria-pressed`) like the context segments beside it, on desktop and on mobile (where the
 * names are only spoken: the row also holds the filters and the count).
 */
export const ViewSwitch = ({ value, onChange, layout = 'bar' }: Props) => {
  const { t } = useTranslation()
  const compact = layout === 'compact'

  return (
    <HStack
      role="group"
      aria-label={t('pooling.search.v2.view.label')}
      gap={0}
      borderWidth="2px"
      borderColor="fg"
      rounded="full"
      p="2px"
      bg="bg.panel"
      flexShrink={0}
    >
      {SEARCH_VIEWS.map((view) => {
        const Icon = ICONS[view]
        const pressed = view === value

        return (
          <Button
            key={view}
            aria-pressed={pressed}
            onClick={() => {
              if (!pressed) {
                onChange(view)
              }
            }}
            size="sm"
            minH={compact ? '10' : '9'}
            minW={compact ? '11' : undefined}
            px={compact ? 2.5 : 3.5}
            rounded="full"
            variant="ghost"
            fontWeight="bold"
            textStyle="sm"
            color="fg"
            {...segmentInteraction(pressed)}
          >
            <Icon aria-hidden />
            {compact ? (
              <VisuallyHidden>
                {t(`pooling.search.v2.view.${view}`)}
              </VisuallyHidden>
            ) : (
              t(`pooling.search.v2.view.${view}`)
            )}
          </Button>
        )
      })}
    </HStack>
  )
}
