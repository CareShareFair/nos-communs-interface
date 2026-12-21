import { Badge, HStack, Text, VisuallyHidden } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

/**
 * The first of a row's names (a user's communities, a community's networks), then « +N » for
 * the others, all of them in the badge's native tooltip and, for assistive technologies, read in
 * full. A native `title` rather than a tooltip component: a page of a hundred rows holds up to
 * two hundred of these cells, and mounting a tooltip for each froze the page for seconds.
 */
export function GroupNamesCell({ names }: { names: readonly string[] }) {
  const { t } = useTranslation()
  if (names.length === 0) return <Text color="fg.muted">-</Text>
  const [first, ...others] = names
  return (
    <HStack gap="2" maxW="56">
      <Text truncate title={first}>
        {first}
      </Text>
      {others.length > 0 && (
        <>
          <Badge
            aria-hidden
            title={names.join(', ')}
            variant="subtle"
            flexShrink={0}
            cursor="help"
            data-testid="group-names-more"
          >
            {t('admin:list.users.columns.more', { count: others.length })}
          </Badge>
          <VisuallyHidden>{`, ${others.join(', ')}`}</VisuallyHidden>
        </>
      )}
    </HStack>
  )
}
