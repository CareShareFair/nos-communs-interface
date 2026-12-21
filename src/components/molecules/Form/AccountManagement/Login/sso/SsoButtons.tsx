import { HStack, Separator, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

interface SsoDividerProps {
  /**
   * Overrides the default "or". Defaults to the register wizard's wording so that screen keeps
   * rendering exactly as before — this component is shared with useCredentialsStep.
   */
  label?: string
}

/** "or" divider between the SSO buttons and the email/password form, matching the decorative library blocks. */
export const SsoDivider = ({ label }: SsoDividerProps = {}) => {
  const { t } = useTranslation()

  return (
    <HStack w="full">
      <Separator flex="1" />
      <Text color="fg.muted" textStyle="sm" flexShrink={0}>
        {label ?? t('login.sso.or')}
      </Text>
      <Separator flex="1" />
    </HStack>
  )
}
