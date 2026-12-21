import { Card, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSparkles } from 'react-icons/lu'

import { RainbowButton } from '@/components/atoms/Button'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link } from '@/routing'

export const AddFromTemplatesCTA = () => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const addFromTemplatesPath = generateContextualPath('addFromTemplates')

  return (
    <Card.Root
      bgGradient="to-br"
      gradientFrom="brand.200"
      gradientTo="brand.400"
      display="flex"
      alignItems="center"
      justifyContent="center"
      rounded="7xl"
      overflow="hidden"
      height="365px"
      my="14"
    >
      <Card.Body p="6">
        <Stack gap="5" align="center" textAlign="center">
          <LuSparkles size={48} color="white" />
          <Stack gap="2">
            <Heading size="lg" color="white">
              {t('pooling.my_materials.index.cta.title')}
            </Heading>
            <Text fontSize="sm" color="white" lineClamp={3}>
              {t('pooling.my_materials.index.cta.description')}
            </Text>
          </Stack>
          <Button asChild size="md" variant="solid" colorPalette="gray">
            <Link to={addFromTemplatesPath}>
              <LuSparkles />
              {t('pooling.my_materials.index.cta.button')}
            </Link>
          </Button>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
