import { chakra, Flex } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuUndo2 } from 'react-icons/lu'

type Props = {
  isChecked: boolean
  canCheck: boolean
  canValidate: boolean
  isLocalMode: boolean
  onToggle: () => void
  onLocalUncheck: () => void
}

export function ChecklistItemActionsCheckbox({
  isChecked,
  canCheck,
  canValidate,
  isLocalMode,
  onToggle,
  onLocalUncheck,
}: Props) {
  const { t } = useTranslation()

  if (!canCheck || canValidate) return null

  return (
    <Flex align="center" gap={3} mt={3}>
      <chakra.button
        type="button"
        onClick={onToggle}
        display="inline-flex"
        alignItems="center"
        gap={1.5}
        fontSize="xs"
        fontWeight="semibold"
        px={3}
        py={1.5}
        borderRadius="full"
        borderWidth="1.5px"
        cursor="pointer"
        transition="all 0.15s"
        color={
          isChecked
            ? { base: 'green.700', _dark: 'green.300' }
            : { base: 'gray.600', _dark: 'gray.300' }
        }
        borderColor={
          isChecked
            ? { base: 'green.300', _dark: 'green.700' }
            : { base: 'gray.300', _dark: 'gray.600' }
        }
        bg={
          isChecked
            ? { base: 'green.100', _dark: 'green.900/60' }
            : { base: 'gray.50', _dark: 'gray.700/40' }
        }
        _hover={{
          bg: isChecked
            ? { base: 'green.200', _dark: 'green.800/60' }
            : { base: 'gray.100', _dark: 'gray.600/40' },
        }}
      >
        {isChecked && <LuCheck size={12} />}
        {isChecked
          ? t('pooling.booking.checklist.booking.confirmedState')
          : t('pooling.booking.checklist.booking.confirmButton')}
      </chakra.button>

      {isChecked && (
        <chakra.button
          type="button"
          onClick={() => {
            if (isLocalMode) {
              onLocalUncheck()
            } else {
              onToggle()
            }
          }}
          display="inline-flex"
          alignItems="center"
          gap={1}
          fontSize="xs"
          color="fg.subtle"
          cursor="pointer"
          _hover={{ color: 'fg.muted' }}
          transition="color 0.15s"
        >
          <LuUndo2 size={11} />
          {t('pooling.booking.checklist.booking.undoLabel')}
        </chakra.button>
      )}
    </Flex>
  )
}
