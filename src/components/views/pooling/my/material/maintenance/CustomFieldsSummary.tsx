import { Box, HStack, Icon, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuListPlus } from 'react-icons/lu'

import {
  formatCustomFieldValue,
  parseCustomFields,
} from '@/components/molecules/Form/Pooling/Material/CustomFieldsMaterialForm/customFieldsUtils'
import { useColorModeValue } from '@/components/ui/color-mode'
import { DataListItem, DataListRoot } from '@/components/ui/data-list'

type Props = {
  customFields: unknown
}

/** Read-only list of the material's custom fields, shown in the log book. */
export function CustomFieldsSummary({ customFields }: Props) {
  const { t, i18n } = useTranslation()
  const textColor = useColorModeValue('gray.700', 'gray.200')
  const iconColor = useColorModeValue('brand.600', 'brand.400')
  const fields = parseCustomFields(customFields)

  if (fields.length === 0) {
    return null
  }

  return (
    <Box mt={6}>
      <HStack mb={2}>
        <Icon as={LuListPlus} color={iconColor} />
        <Text fontWeight="bold" color={textColor}>
          {t('pooling.logBook.customFields.title')}
        </Text>
      </HStack>
      <DataListRoot orientation="horizontal" size="sm">
        {fields.map((field) => (
          <DataListItem
            key={field.label}
            label={field.label}
            value={formatCustomFieldValue(field, {
              locale: i18n.language,
              yes: t('pooling.logBook.customFields.yes'),
              no: t('pooling.logBook.customFields.no'),
            })}
          />
        ))}
      </DataListRoot>
    </Box>
  )
}
