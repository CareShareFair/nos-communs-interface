import { useQuery } from '@apollo/client/react'
import { Badge, HStack, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  type ArticleDraft,
  enumCaseName,
  libraryArticle,
} from '@/domain/contracts/templates/contractTemplateDraft'
import { ContractArticleLibraryDocument } from '@/graphql/api/generated'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  locale: string
  /** Locks already present in the draft: their library entries are offered without the lock. */
  presentLocks: string[]
  onInsert: (article: ArticleDraft) => void
}

/** "Depuis la bibliothèque": the articles of the Communo standard, added untouched. */
export const ArticleLibraryDialog = ({
  open,
  onOpenChange,
  locale,
  presentLocks,
  onInsert,
}: Props) => {
  const { t } = useTranslation()
  const query = useQuery(ContractArticleLibraryDocument, {
    variables: { locale },
    skip: !open,
  })
  const entries = (query.data?.contractArticleLibraryEntries ?? []).filter(
    (e): e is NonNullable<typeof e> => Boolean(e)
  )

  return (
    <DialogRoot
      open={open}
      onOpenChange={(event) => onOpenChange(event.open)}
      size="lg"
      scrollBehavior="inside"
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('contracts.templates.editor.library.title')}
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Stack gap={3}>
            {entries.map((entry) => {
              const condition = enumCaseName(entry.condition)

              return (
                <HStack
                  key={entry.id}
                  align="flex-start"
                  justify="space-between"
                  gap={4}
                  p={3}
                  borderWidth="1px"
                  borderRadius="lg"
                >
                  <Stack gap={1} minW={0}>
                    <HStack gap={2}>
                      <Text fontWeight="bold">{entry.title}</Text>
                      {condition !== 'Always' && (
                        <Badge size="xs" variant="outline">
                          {t(
                            `contracts.templates.editor.conditions.${condition}`,
                            { defaultValue: entry.condition }
                          )}
                        </Badge>
                      )}
                    </HStack>
                    <Text fontSize="sm" color="fg.muted" lineClamp={2}>
                      {entry.body
                        .replace(/<[^>]+>/g, ' ')
                        .replace(/\s+/g, ' ')
                        .trim() || '—'}
                    </Text>
                  </Stack>
                  <Button
                    size="sm"
                    variant="outline"
                    colorPalette="brand"
                    borderRadius="full"
                    flex="none"
                    onClick={() => {
                      onInsert(libraryArticle(entry, presentLocks))
                      onOpenChange(false)
                    }}
                  >
                    {t('contracts.templates.editor.library.insert')}
                  </Button>
                </HStack>
              )
            })}
          </Stack>
        </DialogBody>
        <DialogFooter>
          <DialogCloseTrigger asChild>
            <Button variant="ghost">{t('global:close')}</Button>
          </DialogCloseTrigger>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
