import { Box, Button, Drawer, Portal, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSlidersHorizontal } from 'react-icons/lu'

import { CloseButton } from '@/components/ui/close-button'

import { SortSelect } from '../context/SortSelect'
import { FacetSections, type FacetSectionsProps } from './FacetSections'

type Props = FacetSectionsProps & {
  /** Active filters, shown on the trigger ("Filters · N"). */
  activeCount: number
  onClear: () => void
}

/**
 * Mobile facets: a "Filters · N" button opening a full-screen sheet with the sort then the facet
 * sections, "Clear" in its header and "See N results" pinned at the bottom. Filters apply as soon as they
 * are picked; the bottom button only closes the sheet. A Chakra drawer: focus trapped, Escape
 * closes.
 */
export const FacetsSheet = ({ activeCount, onClear, ...props }: Props) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const total = props.facets.total

  return (
    <Drawer.Root
      open={open}
      onOpenChange={({ open: next }) => setOpen(next)}
      placement="bottom"
      size="full"
    >
      <Drawer.Trigger asChild>
        <Button
          size="sm"
          minH="11"
          rounded="full"
          variant="outline"
          borderWidth="2px"
          borderColor="fg"
          bg="bg.panel"
          color="fg"
          fontWeight="bold"
          flexShrink={0}
          aria-label={t('pooling.search.v2.facets.openWithCount', {
            count: activeCount,
          })}
        >
          <LuSlidersHorizontal aria-hidden />
          {t('pooling.search.v2.facets.trigger', { count: activeCount })}
        </Button>
      </Drawer.Trigger>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content bg="bg.panel">
            <Drawer.Header
              display="grid"
              gridTemplateColumns="1fr auto 1fr"
              alignItems="center"
              px={3}
              py={2}
              borderBottomWidth="2px"
              borderColor="border.muted"
            >
              <Drawer.CloseTrigger asChild position="static">
                <CloseButton size="md" minW="11" minH="11" color="fg" />
              </Drawer.CloseTrigger>
              <Drawer.Title fontFamily="heading" textStyle="lg">
                {t('pooling.search.v2.facets.title')}
              </Drawer.Title>
              <Button
                justifySelf="end"
                variant="plain"
                minH="11"
                fontWeight="bold"
                color="fg"
                textDecoration="underline"
                textUnderlineOffset="3px"
                onClick={onClear}
                disabled={activeCount === 0}
              >
                {t('pooling.search.v2.facets.clear')}
              </Button>
            </Drawer.Header>
            <Drawer.Body px={5} py={4} display="flex" flexDirection="column">
              <Box mb={6}>
                <SortSelect
                  value={props.state.sort}
                  onChange={(sort) => props.updateSearch({ sort })}
                  layout="sheet"
                  withDistance={!!props.distance?.center}
                />
              </Box>
              <FacetSections {...props} bleed={5} />
            </Drawer.Body>
            <Drawer.Footer
              borderTopWidth="2px"
              borderColor="border.muted"
              px={5}
              pt={3}
              pb="calc(var(--chakra-spacing-4) + env(safe-area-inset-bottom))"
            >
              <Button
                width="full"
                minH="12"
                rounded="full"
                borderWidth="2px"
                borderColor="fg"
                bg="brand.solid"
                color="brand.contrast"
                fontWeight="bold"
                textStyle="md"
                onClick={() => setOpen(false)}
              >
                <Text as="span">
                  {total === null
                    ? t('pooling.search.v2.context.showResultsUnknown')
                    : t('pooling.search.v2.context.showResults', {
                        count: total,
                      })}
                </Text>
              </Button>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
