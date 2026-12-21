import { Box, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSun } from 'react-icons/lu'

export const FleetSectionEmptyState = () => {
  const { t } = useTranslation()
  return (
    <VStack align="center" gap={3} py={8} px={2}>
      <Box as="span" display="inline-flex" color="fg.muted" lineHeight={0}>
        <LuSun size={40} strokeWidth={1.5} aria-hidden />
      </Box>
      <Text
        fontSize="sm"
        color="fg.muted"
        textAlign="center"
        maxW="md"
        lineHeight="tall"
      >
        {t('communities.dashboard.fleet.allClear')}
      </Text>
    </VStack>
  )
}
