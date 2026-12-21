import { Box, Text, Textarea } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

type Props = {
  isLocalMode: boolean
  canCheck: boolean
  isChecked: boolean
  textValue: string
  textInputValue: string
  onTextChange: (value: string) => void
  onSubmit: () => void
}

export function ChecklistItemActionsText({
  isLocalMode,
  canCheck,
  isChecked,
  textValue,
  textInputValue,
  onTextChange,
  onSubmit,
}: Props) {
  const { t } = useTranslation()

  return (
    <Box mt={2}>
      {!isLocalMode && textValue && (
        <Box
          mb={2}
          p={2.5}
          borderRadius="md"
          borderWidth="1px"
          borderColor={{ base: 'gray.200', _dark: 'gray.600' }}
          bg={{ base: 'gray.50', _dark: 'gray.800' }}
        >
          <Text
            fontSize="sm"
            whiteSpace="pre-wrap"
            color={{ base: 'gray.700', _dark: 'gray.200' }}
          >
            {textValue}
          </Text>
        </Box>
      )}

      {(isLocalMode || (canCheck && !isChecked)) && (
        <>
          <Textarea
            value={textInputValue}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={t('pooling.booking.checklist.textItem.placeholder')}
            size="sm"
            rows={isLocalMode ? 2 : 3}
            resize="vertical"
            borderRadius="md"
          />
          {!isLocalMode && (
            <Button
              mt={2}
              size="sm"
              colorPalette="brand"
              disabled={!textInputValue.trim()}
              onClick={() => {
                if (textInputValue.trim()) onSubmit()
              }}
            >
              {t('pooling.booking.checklist.textItem.submit')}
            </Button>
          )}
        </>
      )}
    </Box>
  )
}
