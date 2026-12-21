import { HStack, type StackProps, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Tag } from '@/components/ui/tag'

type Props = StackProps & {
  /** Labels of the criteria (see `criteriaRecap`). */
  recap: ReadonlyArray<string>
  size?: 'sm' | 'md' | 'lg'
  /** Shown instead of the chips when there is no criterion ("everything new"). */
  emptyLabel?: string
}

/** A saved search's criteria as read-only chips (dialog recap, "my searches"). */
export const SavedSearchChips = ({
  recap,
  size = 'md',
  emptyLabel,
  ...stackProps
}: Props) => {
  const { t } = useTranslation()

  if (recap.length === 0) {
    return (
      <Text textStyle="sm" color="fg.muted" {...stackProps}>
        {emptyLabel ?? t('pooling.search.v2.save.recap.empty')}
      </Text>
    )
  }

  return (
    <HStack
      as="ul"
      role="list"
      aria-label={t('pooling.search.v2.save.recap.title')}
      gap={1.5}
      wrap="wrap"
      listStyleType="none"
      m={0}
      p={0}
      {...stackProps}
    >
      {recap.map((label, index) => (
        <Tag
          as="li"
          key={`${index}-${label}`}
          size={size}
          rounded="full"
          fontWeight="bold"
          variant="solid"
          bg="bg.inverted"
          color="fg.inverted"
          px={size === 'sm' ? 2 : 3}
        >
          {label}
        </Tag>
      ))}
    </HStack>
  )
}
