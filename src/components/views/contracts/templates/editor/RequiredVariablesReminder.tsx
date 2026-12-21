import { Box, HStack, Text } from '@chakra-ui/react'
import { useCurrentEditor } from '@tiptap/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuTriangleAlert } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import type { TemplateVariable } from './useContractTemplateVariables'

/**
 * The required variables the template does not print yet, as a reminder above the article:
 * publishing waits for them. Clicking one inserts it at the cursor of this article's editor.
 */
export const RequiredVariablesReminder = ({
  missing,
}: {
  missing: TemplateVariable[]
}) => {
  const { t } = useTranslation()
  const { editor } = useCurrentEditor()

  if (missing.length === 0) return null

  return (
    <Box
      role="status"
      borderWidth="1px"
      borderColor="orange.muted"
      bg="orange.subtle"
      borderRadius="lg"
      px={4}
      py={3}
    >
      <HStack gap={2} mb={2} color="orange.fg">
        <LuTriangleAlert aria-hidden />
        <Text fontWeight="bold" fontSize="sm">
          {t('contracts.templates.editor.required.title')}
        </Text>
      </HStack>
      <Text fontSize="xs" color="fg.muted" mb={2}>
        {t('contracts.templates.editor.required.hint')}
      </Text>
      <HStack gap={2} flexWrap="wrap">
        {missing.map((variable) => (
          <Button
            key={variable.key}
            size="xs"
            variant="outline"
            colorPalette="orange"
            borderRadius="full"
            title={variable.description}
            aria-label={t('contracts.templates.editor.required.insert', {
              label: variable.label,
            })}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() =>
              editor?.chain().focus().insertVariable(variable.key).run()
            }
          >
            {variable.label}
          </Button>
        ))}
      </HStack>
    </Box>
  )
}
