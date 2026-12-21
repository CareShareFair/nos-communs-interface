import { Heading } from '@chakra-ui/react'
import { createContext, type ReactNode, useContext, useId } from 'react'

type FacetSectionContextValue = {
  /** Id of the title of the collapsible section the facet sits in. */
  titleId: string
  /** The facet is one of several in its section: it keeps a sub-heading of its own. */
  sub: boolean
}

const FacetSectionContext = createContext<FacetSectionContextValue | null>(null)

export const FacetSectionProvider = FacetSectionContext.Provider

/** Wraps a facet sharing its section with others, so that it keeps a sub-heading. */
export const FacetSubsection = ({ children }: { children: ReactNode }) => {
  const section = useContext(FacetSectionContext)

  return (
    <FacetSectionContext.Provider
      value={section ? { ...section, sub: true } : null}
    >
      {children}
    </FacetSectionContext.Provider>
  )
}

/**
 * The heading of a facet and the id labelling it. Alone in a collapsible section, the facet
 * has no heading of its own: the section's title names it. Sharing its section, it gets an h3
 * under the section's h2; outside any section (on its own), an h2.
 */
export const useFacetHeading = (
  title: string
): { headingId: string; heading: ReactNode } => {
  const section = useContext(FacetSectionContext)
  const ownId = useId()

  if (section && !section.sub) {
    return { headingId: section.titleId, heading: null }
  }

  return {
    headingId: ownId,
    heading: section ? (
      <Heading as="h3" textStyle="sm" fontWeight="bold" id={ownId}>
        {title}
      </Heading>
    ) : (
      <Heading as="h2" textStyle="md" fontWeight="bold" id={ownId}>
        {title}
      </Heading>
    ),
  }
}
