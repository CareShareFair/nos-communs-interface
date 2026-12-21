import { Box, IconButton, Input, InputGroup } from '@chakra-ui/react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSearch, FaTimes } from 'react-icons/fa'

interface SearchFormData {
  searchTerms: string
}

interface CommunitiesSearchBarProps {
  searchTerms: string
  onSearchChange: (searchTerms: string) => void
  onReset: () => void
  placeholder?: string
}

export const CommunitiesSearchBar = ({
  searchTerms,
  onSearchChange,
  onReset,
  placeholder,
}: CommunitiesSearchBarProps) => {
  const { t } = useTranslation()

  const { register, watch, setValue } = useForm<SearchFormData>({
    defaultValues: {
      searchTerms,
    },
  })

  const formSearchTerms = watch('searchTerms')

  // Update parent when form value changes
  useEffect(() => {
    onSearchChange(formSearchTerms)
  }, [formSearchTerms, onSearchChange])

  const handleReset = () => {
    setValue('searchTerms', '')
    onReset()
  }

  return (
    <Box
      my={{ base: 2, md: 2 }}
      minW={{ base: '0', md: '400px' }}
      w={{ base: '100%', md: 'auto' }}
      display="flex"
      justifyContent="center"
    >
      <InputGroup
        maxW={{ base: '100%', md: '400px' }}
        w="100%"
        startElement={<FaSearch />}
        endElement={
          <IconButton
            aria-label="Reset"
            variant="ghost"
            size="sm"
            onClick={handleReset}
          >
            <FaTimes />
          </IconButton>
        }
      >
        <Input
          aria-label={
            placeholder || t('pooling.search.noCommunity.search_placeholder')
          }
          placeholder={
            placeholder || t('pooling.search.noCommunity.search_placeholder')
          }
          {...register('searchTerms')}
          bg="white"
          _dark={{ bg: 'gray.700' }}
          pl={10}
          rounded="xl"
          borderWidth="2px"
          borderColor="gray.200"
          _hover={{
            borderColor: 'gray.300',
            _dark: {
              borderColor: 'gray.500',
            },
          }}
          _focus={{
            borderColor: 'brand.400',
            // Written as the ramp's own custom property rather than `brand.400`, because this is
            // a raw CSS string: Chakra emits a variable for a semantic token only where a style
            // prop uses it, so `var(--chakra-colors-brand-400)` resolves to nothing here. The
            // fallback is the token's, so the platform still gets Communo yellow.
            boxShadow:
              '0 0 0 1px var(--communo-brand-400, var(--chakra-colors-yellow-400))',
            transform: 'scale(1.02)',
            transition: 'all 0.2s ease-in-out',
          }}
          transition="all 0.2s ease-in-out"
        />
      </InputGroup>
    </Box>
  )
}
