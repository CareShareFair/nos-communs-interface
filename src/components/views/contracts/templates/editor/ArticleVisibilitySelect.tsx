import { createListCollection, HStack, Text } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuEye } from 'react-icons/lu'

import {
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@/components/ui/select'
import { ContractArticleCondition } from '@/graphql/api/generated'

/** The conditions the back evaluates, in the order the select shows them. */
export const ARTICLE_CONDITIONS: ContractArticleCondition[] = [
  ContractArticleCondition.Always,
  ContractArticleCondition.InsuranceRequired,
  ContractArticleCondition.InsuranceNotRequired,
  ContractArticleCondition.HasSecurityDeposit,
  ContractArticleCondition.HasConsumables,
  ContractArticleCondition.HasCommonNetworks,
  ContractArticleCondition.IsContract,
  ContractArticleCondition.IsReport,
]

type Props = {
  value: string
  onChange: (condition: ContractArticleCondition) => void
  disabled?: boolean
}

/** "Afficher cet article : toujours / seulement si…". */
export const ArticleVisibilitySelect = ({
  value,
  onChange,
  disabled = false,
}: Props) => {
  const { t } = useTranslation()
  const collection = useMemo(
    () =>
      createListCollection({
        items: ARTICLE_CONDITIONS.map((condition) => ({
          value: condition,
          label: t(`contracts.templates.editor.conditions.${condition}`),
        })),
      }),
    [t]
  )

  return (
    <HStack
      gap={3}
      flexWrap="wrap"
      px={4}
      py={3}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.subtle"
    >
      <LuEye aria-hidden />
      <Text fontWeight="bold" fontSize="sm">
        {t('contracts.templates.editor.articles.showWhen')}
      </Text>
      <SelectRoot
        collection={collection}
        value={[value]}
        onValueChange={(event) => {
          const next = event.value[0] as ContractArticleCondition | undefined
          if (next) onChange(next)
        }}
        size="sm"
        width={{ base: 'full', md: '320px' }}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValueText />
        </SelectTrigger>
        <SelectContent portalled>
          {collection.items.map((item) => (
            <SelectItem item={item} key={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </SelectRoot>
    </HStack>
  )
}
