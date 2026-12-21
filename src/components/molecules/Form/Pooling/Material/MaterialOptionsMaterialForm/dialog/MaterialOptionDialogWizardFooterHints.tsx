import { HStack, Kbd, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

type Props = {
  borderTopColor: string
}

export const MaterialOptionDialogWizardFooterHints = ({
  borderTopColor,
}: Props) => {
  const { t } = useTranslation()
  return (
    <HStack
      as="footer"
      w="full"
      justify="flex-end"
      align="center"
      flexWrap="wrap"
      gapX={5}
      gapY={2}
      pt={5}
      mt={4}
      borderTopWidth="1px"
      borderTopColor={borderTopColor}
    >
      <HStack gap={2} align="center">
        <Kbd size="sm">{t('global:keyboard.escape')}</Kbd>
        <Text fontSize="xs" color="fg.muted">
          {t('pooling.form.addons.wizard.keyboardHintEsc')}
        </Text>
      </HStack>
      <Text fontSize="xs" color="fg.subtle" aria-hidden>
        ·
      </Text>
      <HStack gap={2} align="center">
        <HStack gap={1}>
          <Kbd size="sm">↑</Kbd>
          <Kbd size="sm">↓</Kbd>
        </HStack>
        <Text fontSize="xs" color="fg.muted">
          {t('pooling.form.addons.wizard.keyboardHintArrows')}
        </Text>
      </HStack>
      <Text fontSize="xs" color="fg.subtle" aria-hidden>
        ·
      </Text>
      <HStack gap={2} align="center">
        <Kbd size="sm">{t('global:keyboard.enter')}</Kbd>
        <Text fontSize="xs" color="fg.muted">
          {t('pooling.form.addons.wizard.keyboardHintEnter')}
        </Text>
      </HStack>
    </HStack>
  )
}
