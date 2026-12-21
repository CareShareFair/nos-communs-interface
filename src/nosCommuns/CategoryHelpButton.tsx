// Nos Communs : petit « ? » qui affiche, au clic ou au toucher, ce que contient
// une catégorie (sa description, saisie dans l'administration).

import { chakra, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCircleHelp } from 'react-icons/lu'

import {
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverRoot,
  PopoverTrigger,
} from '@/components/ui/popover'

export const CategoryHelpButton = ({
  name,
  description,
}: {
  name: string
  description: string
}) => {
  const { t } = useTranslation()
  return (
    <PopoverRoot positioning={{ placement: 'bottom-end' }} lazyMount>
      <PopoverTrigger asChild>
        <chakra.button
          type="button"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          flexShrink={0}
          w="36px"
          h="36px"
          rounded="full"
          color="fg.muted"
          cursor="pointer"
          _hover={{ bg: 'bg.emphasized', color: 'fg' }}
          aria-label={t('pooling.form.categories.help', { name })}
        >
          <LuCircleHelp size={18} />
        </chakra.button>
      </PopoverTrigger>
      <PopoverContent maxW="xs">
        <PopoverArrow />
        <PopoverBody>
          <Text fontWeight="semibold" fontSize="sm" mb={1}>
            {name}
          </Text>
          <Text fontSize="sm" whiteSpace="pre-line">
            {description}
          </Text>
        </PopoverBody>
      </PopoverContent>
    </PopoverRoot>
  )
}
