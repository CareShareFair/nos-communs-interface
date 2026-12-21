import { HStack, Input, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCopy, LuTrash } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import type { ArticleDraft } from '@/domain/contracts/templates/contractTemplateDraft'
import type { ContractArticleCondition } from '@/graphql/api/generated'

import { ArticleVisibilitySelect } from './ArticleVisibilitySelect'
import { ContractArticleEditor } from './ContractArticleEditor'
import type { TemplateVariable } from './useContractTemplateVariables'
import { RequiredVariablesReminder } from './RequiredVariablesReminder'

type Props = {
  article: ArticleDraft
  position: number
  variables: TemplateVariable[]
  /** Required variables the template does not print yet (from the live preview). */
  missingVariables: TemplateVariable[]
  onPatch: (patch: Partial<Omit<ArticleDraft, 'key' | 'id'>>) => void
  onDuplicate: () => void
  onRemove: () => void
}

/** The centre column: one article, its title, its visibility, its body and the variables to drop in. */
export const ArticlePane = ({
  article,
  position,
  variables,
  missingVariables,
  onPatch,
  onDuplicate,
  onRemove,
}: Props) => {
  const { t } = useTranslation()
  // An unsaved locked article (a library slip) can still be removed.
  const locked = article.lock !== null && article.id !== null

  return (
    <Stack gap={5} flex="1" minH={0}>
      <HStack
        align="flex-start"
        justify="space-between"
        gap={4}
        flexWrap="wrap"
      >
        <Stack gap={0} flex="1 1 320px" minW={0}>
          <Text fontSize="sm" color="fg.muted">
            {t('contracts.templates.editor.articles.number', {
              number: position + 1,
            })}
          </Text>
          <Input
            aria-label={t('contracts.templates.editor.articles.titleLabel')}
            value={article.title}
            onChange={(event) => onPatch({ title: event.target.value })}
            variant="flushed"
            fontSize="2xl"
            fontWeight="bold"
          />
        </Stack>
        <HStack gap={2}>
          <Button
            variant="outline"
            size="sm"
            borderRadius="full"
            onClick={onDuplicate}
          >
            <LuCopy />
            {t('contracts.templates.actions.duplicate')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            borderRadius="full"
            colorPalette="red"
            onClick={onRemove}
            disabled={locked}
            title={
              locked
                ? t('contracts.templates.editor.articles.lockedNote')
                : undefined
            }
          >
            <LuTrash />
            {t('contracts.templates.actions.delete')}
          </Button>
        </HStack>
      </HStack>

      <ArticleVisibilitySelect
        value={article.condition}
        onChange={(condition: ContractArticleCondition) =>
          onPatch({ condition })
        }
        // Locked articles always show (parties) or show on every contract (signatures).
        disabled={article.lock !== null}
      />

      {/* The reminder inserts at the cursor, so it lives inside the editor's TipTap context. */}
      <ContractArticleEditor
        key={article.key}
        value={article.body}
        variables={variables}
        onChange={(body) => onPatch({ body })}
        before={<RequiredVariablesReminder missing={missingVariables} />}
      />
    </Stack>
  )
}
