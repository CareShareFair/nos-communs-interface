import { Alert, Button, chakra, HStack, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { ListIgnored } from './useListUrlState'

/**
 * States what the URL asked for and the list does not apply: an old link, a field renamed, a
 * criterion this transport cannot honour yet. The list then shows MORE rows than asked for, so
 * the loss is never silent; removing it from the URL is the viewer's choice.
 */
export function IgnoredNotice({
  ignored,
  onDrop,
}: {
  ignored: readonly ListIgnored[]
  onDrop: () => void
}) {
  const { t } = useTranslation()
  if (ignored.length === 0) return null

  return (
    <Alert.Root status="warning" variant="subtle">
      <Alert.Indicator />
      <Stack gap="2" flex="1">
        <Alert.Title>
          {t('admin:list.ignored', { count: ignored.length })}
        </Alert.Title>
        <Alert.Description>
          <HStack gap="2" wrap="wrap">
            {ignored.map((part, index) => (
              <chakra.code key={`${part.param}-${index}`} fontSize="xs">
                {part.param}={part.raw}
              </chakra.code>
            ))}
          </HStack>
        </Alert.Description>
      </Stack>
      <Button size="xs" variant="outline" onClick={onDrop}>
        {t('admin:list.ignoredDrop')}
      </Button>
    </Alert.Root>
  )
}
