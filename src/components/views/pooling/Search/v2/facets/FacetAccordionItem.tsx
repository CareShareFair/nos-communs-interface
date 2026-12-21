import {
  Accordion,
  Box,
  Heading,
  HStack,
  Text,
  useAccordionItemContext,
  VisuallyHidden,
} from '@chakra-ui/react'
import { type ReactNode, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown } from 'react-icons/lu'

import { FacetSectionProvider } from './FacetSectionContext'

type Props = {
  value: string
  title: string
  icon: ReactNode
  /** Active filters of the section: a counter on its header while it is collapsed. */
  activeCount: number
  /** Side padding of the header and content, aligned on the container's. */
  inset: number
  children: ReactNode
}

/** Counter of the active filters of a collapsed section, read out with the title. */
const ActiveBadge = ({ count }: { count: number }) => {
  const { t } = useTranslation()
  const { expanded } = useAccordionItemContext()

  if (expanded || count === 0) {
    return null
  }

  return (
    <>
      <Box
        as="span"
        aria-hidden
        data-testid="facet-section-badge"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        minW="5"
        h="5"
        px={1.5}
        rounded="full"
        bg="brand.solid"
        color="brand.contrast"
        borderWidth="1px"
        borderColor="fg"
        textStyle="xs"
        fontWeight="bold"
        fontVariantNumeric="tabular-nums"
      >
        {count}
      </Box>
      <VisuallyHidden>
        {t('pooling.search.v2.facets.sections.active', { count })}
      </VisuallyHidden>
    </>
  )
}

/**
 * A collapsible facet section with the icon tile and title of the groups of the material
 * form's conditions tab (`GroupAccordionItem`), laid flat: edge to edge, no card, sections
 * apart by a divider only. Its title is the h2 of the
 * section: the facets inside are labelled by it (`useFacetHeading`).
 */
export const FacetAccordionItem = ({
  value,
  title,
  icon,
  activeCount,
  inset,
  children,
}: Props) => {
  const titleId = useId()

  return (
    <Accordion.Item value={value} borderBottomWidth="1px" borderColor="border">
      <Heading as="h2" textStyle="sm" fontWeight="bold">
        <Accordion.ItemTrigger
          px={Math.max(inset, 3)}
          py={2.5}
          minH="11"
          gap={2.5}
          borderRadius="none"
          cursor="pointer"
          _hover={{ bg: 'bg.subtle' }}
        >
          <Box
            p={1.5}
            bg="brand.subtle"
            color="brand.fg"
            borderRadius="md"
            flexShrink={0}
            aria-hidden
          >
            {icon}
          </Box>
          <HStack flex={1} gap={2} minW={0}>
            <Text as="span" id={titleId} textAlign="start" minW={0}>
              {title}
            </Text>
            <ActiveBadge count={activeCount} />
          </HStack>
          <Accordion.ItemIndicator>
            <LuChevronDown aria-hidden />
          </Accordion.ItemIndicator>
        </Accordion.ItemTrigger>
      </Heading>
      <Accordion.ItemContent>
        <Box px={Math.max(inset, 3)} pt={1} pb={4}>
          <FacetSectionProvider value={{ titleId, sub: false }}>
            {children}
          </FacetSectionProvider>
        </Box>
      </Accordion.ItemContent>
    </Accordion.Item>
  )
}
