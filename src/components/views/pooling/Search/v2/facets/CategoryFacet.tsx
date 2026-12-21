import {
  Accordion,
  HStack,
  Skeleton,
  Stack,
  Text,
  VisuallyHidden,
} from '@chakra-ui/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown } from 'react-icons/lu'

import type { FacetCategory } from '../searchFacets'
import { buildCategoryTree, type CategoryNode } from './categoryTree'
import { FacetCheckbox } from './FacetOption'
import { useFacetHeading } from './FacetSectionContext'

type Props = {
  /** Counters; null while unknown or degraded. */
  categories: FacetCategory[] | null
  selected: string[]
  /** Label of a picked category the counters do not list. */
  labelOf: (slug: string) => string
  loading: boolean
  onToggle: (slug: string) => void
}

type ListProps = {
  nodes: CategoryNode[]
  depth: number
  expanded: string[]
  onExpandedChange: (expanded: string[]) => void
  onToggle: (slug: string) => void
}

const CategoryList = ({ nodes, depth, ...props }: ListProps) => {
  const { t } = useTranslation()
  const { expanded, onExpandedChange, onToggle } = props

  return (
    <Accordion.Root
      multiple
      variant="plain"
      value={expanded}
      onValueChange={({ value }) => onExpandedChange(value)}
    >
      {nodes.map((node) => (
        <Accordion.Item key={node.key} value={node.key} ps={depth * 6}>
          <HStack gap={0}>
            <FacetCheckbox
              label={node.label}
              count={node.count}
              checked={
                node.checked ||
                (node.hasCheckedDescendant ? 'indeterminate' : false)
              }
              onToggle={() => onToggle(node.slug)}
            />
            {node.children.length > 0 && (
              <Accordion.ItemTrigger
                width="auto"
                minW="11"
                minH="11"
                justifyContent="center"
                aria-label={t('pooling.search.v2.facets.categories.expand', {
                  name: node.label,
                })}
              >
                <Accordion.ItemIndicator>
                  <LuChevronDown aria-hidden />
                </Accordion.ItemIndicator>
              </Accordion.ItemTrigger>
            )}
          </HStack>
          {node.children.length > 0 && (
            <Accordion.ItemContent>
              <Accordion.ItemBody py={0}>
                <CategoryList nodes={node.children} depth={1} {...props} />
              </Accordion.ItemBody>
            </Accordion.ItemContent>
          )}
        </Accordion.Item>
      ))}
    </Accordion.Root>
  )
}

/**
 * Category facet: a tree of checkboxes with counters, sub-categories in accordions. Checking a
 * category unchecks its ancestors and descendants (`toggleCategory`); a branch holding a
 * picked category opens by itself once, and stays as the user leaves it afterwards.
 */
export const CategoryFacet = ({
  categories,
  selected,
  labelOf,
  loading,
  onToggle,
}: Props) => {
  const { t } = useTranslation()
  const { headingId, heading } = useFacetHeading(
    t('pooling.search.v2.facets.categories.label')
  )
  const helpId = useId()
  const tree = useMemo(
    () => buildCategoryTree(categories ?? [], selected, labelOf),
    [categories, selected, labelOf]
  )

  const [expanded, setExpanded] = useState<string[]>([])
  const autoOpened = useRef(new Set<string>())
  useEffect(() => {
    const toOpen: string[] = []
    const visit = (nodes: CategoryNode[]) => {
      for (const node of nodes) {
        if (node.hasCheckedDescendant && !autoOpened.current.has(node.key)) {
          autoOpened.current.add(node.key)
          toOpen.push(node.key)
        }
        visit(node.children)
      }
    }
    visit(tree)
    if (toOpen.length > 0) {
      setExpanded((current) => [...new Set([...current, ...toOpen])])
    }
  }, [tree])

  return (
    <Stack as="section" gap={1} aria-labelledby={headingId}>
      {heading}
      <VisuallyHidden id={helpId}>
        {t('pooling.search.v2.facets.categories.help')}
      </VisuallyHidden>
      {categories === null && loading ? (
        <Stack gap={3} aria-hidden>
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} height="5" />
          ))}
        </Stack>
      ) : tree.length === 0 ? (
        <Text textStyle="sm" color="fg.muted">
          {t('pooling.search.v2.facets.categories.empty')}
        </Text>
      ) : (
        <div role="group" aria-labelledby={headingId} aria-describedby={helpId}>
          <CategoryList
            nodes={tree}
            depth={0}
            expanded={expanded}
            onExpandedChange={setExpanded}
            onToggle={onToggle}
          />
        </div>
      )}
    </Stack>
  )
}
