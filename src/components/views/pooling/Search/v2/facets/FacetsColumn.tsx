import { Box } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { FacetSections, type FacetSectionsProps } from './FacetSections'

type Props = FacetSectionsProps & {
  /**
   * The page fits the viewport (map view): the column fills its cell and scrolls on its own.
   * Otherwise its content is sticky under the fixed header while the page scrolls.
   */
  fill?: boolean
}

/**
 * Where the content of the column sticks: under the sticky toolbar of the results, whose bottom
 * edge the layout publishes on their common parent (`useStuck`), else under the fixed header.
 */
const STICKY_TOP = 'var(--search-sticky-bottom, 5rem)'

/**
 * Desktop facet column: a full-height panel along the results, its content sticky under the
 * fixed header and the toolbar, and scrolling on its own when taller than the viewport.
 */
export const FacetsColumn = ({ fill = false, ...props }: Props) => {
  const { t } = useTranslation()
  const scroll = {
    overflowY: 'auto',
    css: { scrollbarWidth: 'thin', overscrollBehavior: 'contain' },
  } as const

  return (
    <Box
      as="aside"
      aria-label={t('pooling.search.v2.facets.title')}
      bg="bg.panel"
      borderEndWidth="2px"
      borderColor="border.muted"
      alignSelf="stretch"
      minW={0}
      {...(fill && { minH: 0, ...scroll })}
    >
      <Box
        px={4}
        py={4}
        {...(!fill && {
          position: 'sticky',
          top: STICKY_TOP,
          maxH: `calc(100vh - ${STICKY_TOP})`,
          ...scroll,
        })}
      >
        <FacetSections {...props} bleed={4} />
      </Box>
    </Box>
  )
}
