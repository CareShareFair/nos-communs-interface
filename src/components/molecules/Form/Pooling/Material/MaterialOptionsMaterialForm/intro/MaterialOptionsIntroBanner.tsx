import { Box, Flex, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPackagePlus } from 'react-icons/lu'

export const MaterialOptionsIntroBanner = () => {
  const { t } = useTranslation()
  return (
    <Box
      p={{ base: 4, md: 5 }}
      borderRadius="xl"
      bgGradient="to-l"
      gradientFrom="brand.300"
      gradientTo="brand.500"
      borderWidth="1px"
      borderColor="brand.200"
      boxShadow="sm"
    >
      <HStack align="flex-start" gap={4}>
        <Flex
          align="center"
          justify="center"
          flexShrink={0}
          boxSize={{ base: '12', sm: '14' }}
          rounded="xl"
          color="white"
          boxShadow="md"
        >
          <Box as={LuPackagePlus} fontSize="xl" aria-hidden />
        </Flex>
        <VStack align="start" gap={1.5} flex="1" minW={0}>
          <Text
            as="h3"
            fontSize="md"
            fontWeight="bold"
            letterSpacing="tight"
            color="white"
          >
            {t('pooling.form.addons.title')}
          </Text>
          <Text fontSize="sm" lineHeight="1.65" color="white">
            {t('pooling.form.addons.description')}
          </Text>
        </VStack>
      </HStack>
    </Box>
  )
}
