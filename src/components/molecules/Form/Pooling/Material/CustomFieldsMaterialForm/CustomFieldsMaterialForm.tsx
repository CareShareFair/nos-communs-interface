import { useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  Grid,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuPlus, LuTrash2 } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuItemGroup,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/menu'
import { MaterialCustomFieldSuggestionsDocument } from '@/graphql/api/generated'

import type { EditMaterialFormFormValues } from '../types'
import {
  availableSuggestions,
  type CustomFieldType,
  hasLabel,
  parseCustomFieldSuggestions,
} from './customFieldsUtils'
import { CustomFieldValueInput } from './CustomFieldValueInput'
import { NewCustomFieldForm } from './NewCustomFieldForm'

type Props = {
  materialId: string
}

/**
 * Owner-defined fields of the material. Adding a field starts from the ones
 * the owner already uses on other materials, so labels stay consistent across
 * an inventory; "New field" covers the rest.
 */
export function CustomFieldsMaterialForm({ materialId }: Props) {
  const { t } = useTranslation()
  const { control, watch } = useFormContext<EditMaterialFormFormValues>()
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'customFields',
  })
  const current = watch('customFields') ?? []
  const [isCreating, setIsCreating] = useState(false)

  const { data, loading } = useQuery(MaterialCustomFieldSuggestionsDocument, {
    variables: { materialId },
  })
  const suggestions = useMemo(
    () =>
      availableSuggestions(
        parseCustomFieldSuggestions(
          data?.ownerMaterialCustomFieldSuggestions?.fieldsJson
        ),
        current
      ),
    [data, current]
  )

  const addField = (label: string, type: CustomFieldType) => {
    append({ label, type, value: type === 'boolean' ? 'false' : '' })
    setIsCreating(false)
  }

  return (
    <Stack gap={4}>
      {fields.length === 0 && !isCreating && (
        <Text fontSize="sm" color="fg.subtle">
          {t('pooling.form.customFields.empty')}
        </Text>
      )}

      {fields.map((field, index) => (
        <Grid
          key={field.id}
          templateColumns={{ base: '1fr auto', md: '14rem 1fr auto' }}
          gap={3}
          alignItems="center"
        >
          <HStack gap={2} minW={0}>
            <Text fontSize="sm" fontWeight="medium" truncate>
              {field.label}
            </Text>
            <Badge size="xs" variant="subtle" flexShrink={0}>
              {t(`pooling.form.customFields.types.${field.type}`)}
            </Badge>
          </HStack>
          <Box
            gridColumn={{ base: '1 / -1', md: 'auto' }}
            gridRow={{ base: 2, md: 'auto' }}
          >
            <CustomFieldValueInput
              index={index}
              type={field.type}
              label={field.label}
            />
          </Box>
          <IconButton
            size="xs"
            variant="ghost"
            colorPalette="red"
            aria-label={t('pooling.form.customFields.remove', {
              label: field.label,
            })}
            onClick={() => remove(index)}
          >
            <LuTrash2 />
          </IconButton>
        </Grid>
      ))}

      {isCreating ? (
        <NewCustomFieldForm
          isLabelTaken={(label) => hasLabel(current, label)}
          onAdd={addField}
          onCancel={() => setIsCreating(false)}
        />
      ) : suggestions.length > 0 ? (
        <MenuRoot positioning={{ placement: 'bottom-start' }}>
          <MenuTrigger asChild>
            <Button variant="outline" size="sm" alignSelf="flex-start">
              <LuPlus />
              {t('pooling.form.customFields.add')}
            </Button>
          </MenuTrigger>
          <MenuContent>
            <MenuItemGroup title={t('pooling.form.customFields.suggestions')}>
              {suggestions.map((suggestion) => (
                <MenuItem
                  key={`${suggestion.label}-${suggestion.type}`}
                  value={`${suggestion.label}-${suggestion.type}`}
                  onClick={() => addField(suggestion.label, suggestion.type)}
                >
                  {suggestion.label}
                  <Badge size="xs" variant="subtle" ms="auto">
                    {t(`pooling.form.customFields.types.${suggestion.type}`)}
                  </Badge>
                </MenuItem>
              ))}
            </MenuItemGroup>
            <MenuSeparator />
            <MenuItem value="new" onClick={() => setIsCreating(true)}>
              <LuPlus />
              {t('pooling.form.customFields.new.title')}
            </MenuItem>
          </MenuContent>
        </MenuRoot>
      ) : (
        <Button
          variant="outline"
          size="sm"
          alignSelf="flex-start"
          // Wait for the suggestions, otherwise an early click skips them.
          loading={loading}
          onClick={() => setIsCreating(true)}
        >
          <LuPlus />
          {t('pooling.form.customFields.add')}
        </Button>
      )}
    </Stack>
  )
}
