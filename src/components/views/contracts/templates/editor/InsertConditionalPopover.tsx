import { createListCollection, IconButton, Stack, Text } from '@chakra-ui/react'
import type { Editor } from '@tiptap/react'
import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuGitBranch } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverRoot,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ContractArticleCondition } from '@/graphql/api/generated'

import { ARTICLE_CONDITIONS } from './ArticleVisibilitySelect'
import { conditionalBlockLabelKey } from './extensions/conditionalBlockLabel'

/** Maps the GraphQL enum case to the `data-if` key the back evaluates. */
export const conditionKeyOf = (condition: ContractArticleCondition): string =>
  condition.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()

/** "Bloc conditionnel": pick a condition (and whether it is negated), then wrap the selection. */
export const InsertConditionalPopover = ({ editor }: { editor: Editor }) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [condition, setCondition] = useState<ContractArticleCondition>(
    ContractArticleCondition.InsuranceRequired
  )
  const [negated, setNegated] = useState(false)
  const collection = useMemo(
    () =>
      createListCollection({
        items: ARTICLE_CONDITIONS.filter(
          (c) => c !== ContractArticleCondition.Always
        ).map((c) => ({
          value: c,
          label: t(`contracts.templates.editor.conditions.${c}`),
        })),
      }),
    [t]
  )

  return (
    <PopoverRoot
      open={open}
      onOpenChange={(event) => setOpen(event.open)}
      positioning={{ placement: 'bottom-start' }}
    >
      <PopoverTrigger asChild>
        <IconButton
          aria-label={t('contracts.templates.editor.toolbar.conditional')}
          title={t('contracts.templates.editor.toolbar.conditional')}
          variant="ghost"
          size="sm"
          onMouseDown={(event) => event.preventDefault()}
        >
          <LuGitBranch />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent w="320px">
        <PopoverArrow />
        <PopoverBody>
          <Stack gap={3}>
            <Text fontSize="sm" color="fg.muted">
              {t('contracts.templates.editor.conditional.help')}
            </Text>
            <SelectRoot
              collection={collection}
              value={[condition]}
              onValueChange={(event) => {
                const next = event.value[0] as
                  ContractArticleCondition | undefined
                if (next) setCondition(next)
              }}
              size="sm"
            >
              <SelectTrigger>
                <SelectValueText />
              </SelectTrigger>
              <SelectContent portalled={false}>
                {collection.items.map((item) => (
                  <SelectItem item={item} key={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </SelectRoot>
            <Switch
              checked={negated}
              onCheckedChange={(event) => setNegated(!!event.checked)}
              size="sm"
            >
              {t('contracts.templates.editor.conditional.negate')}
            </Switch>
            <Text fontSize="xs" color="fg.muted">
              {t('contracts.templates.editor.conditional.preview', {
                statement: t(conditionalBlockLabelKey(condition, negated)),
              })}
            </Text>
            <Button
              colorPalette="brand"
              size="sm"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .insertConditional(conditionKeyOf(condition), negated)
                  .run()
                setOpen(false)
              }}
            >
              {t('contracts.templates.editor.conditional.insert')}
            </Button>
          </Stack>
        </PopoverBody>
      </PopoverContent>
    </PopoverRoot>
  )
}
