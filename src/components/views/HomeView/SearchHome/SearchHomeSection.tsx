import { HStack, Stack, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import { H2 } from '@/components/atoms/Heading'
import { Link } from '@/routing'

type Props = {
  /** Id of the heading, which names the section (a labelled region). */
  id: string
  title: ReactNode
  /** "See all" link on the right of the heading. */
  action?: {
    to: string
    label: string
    /** Fuller wording when the visible label is terse: the link's description. */
    ariaLabel?: string
  }
  children: ReactNode
}

/** Heading of every section of the connected home, so they all read the same. */
export const sectionTitleProps = {
  fontSize: { base: 'lg', md: '1.375rem' },
  fontWeight: 'bold',
  lineHeight: '1.25',
  letterSpacing: '-0.01em',
} as const

/**
 * A section of the connected home: a left-aligned heading, an optional "See all" link on its
 * right, then the content.
 */
export const SearchHomeSection = ({ id, title, action, children }: Props) => (
  <Stack as="section" aria-labelledby={id} gap={{ base: 2.5, md: 3.5 }}>
    <HStack justify="space-between" align="baseline" gap={4}>
      <H2 id={id} {...sectionTitleProps}>
        {title}
      </H2>
      {action && (
        // Named by its visible label and the section ("Tout voir, Dans vos communautés"):
        // the visible text leads the name (WCAG 2.5.3); the fuller wording describes it.
        <Link
          to={action.to}
          aria-labelledby={`${id}-action ${id}`}
          aria-describedby={action.ariaLabel ? `${id}-action-hint` : undefined}
        >
          {/* `hidden`: out of the name and of the page, still a description. */}
          {action.ariaLabel && (
            <span hidden id={`${id}-action-hint`}>
              {action.ariaLabel}
            </span>
          )}
          <Text
            id={`${id}-action`}
            as="span"
            display="inline-flex"
            alignItems="center"
            minH="11"
            textStyle="sm"
            fontWeight="bold"
            color="brand.fg"
            whiteSpace="nowrap"
            _hover={{ textDecoration: 'underline' }}
          >
            {action.label}
          </Text>
        </Link>
      )}
    </HStack>
    {children}
  </Stack>
)
