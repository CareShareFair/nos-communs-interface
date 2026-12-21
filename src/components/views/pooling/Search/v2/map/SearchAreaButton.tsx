import { Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuRefreshCw } from 'react-icons/lu'

type Props = {
  /** Phone: "Search here", the short label. */
  compact?: boolean
  onClick: () => void
}

/**
 * "Search this area", floating at the top of the map once the user moved it: the visible area
 * becomes the search's. Above the markers (the map is its own stacking context).
 */
export const SearchAreaButton = ({ compact = false, onClick }: Props) => {
  const { t } = useTranslation()

  return (
    <Button
      position="absolute"
      top={3}
      insetStart="50%"
      transform="translateX(-50%)"
      zIndex={3}
      size="sm"
      minH="10"
      px={4}
      rounded="full"
      borderWidth="2px"
      borderColor="fg"
      bg="bg.panel"
      color="fg"
      fontWeight="bold"
      boxShadow="lg"
      _hover={{ bg: 'bg.muted' }}
      onClick={onClick}
      data-testid="search-map-area"
    >
      <LuRefreshCw aria-hidden />
      {t(
        compact
          ? 'pooling.search.v2.map.searchHere'
          : 'pooling.search.v2.map.searchArea'
      )}
    </Button>
  )
}
