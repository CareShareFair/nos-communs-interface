import {
  Box,
  Container,
  ContainerProps,
  Flex,
  Heading,
  Stack,
} from '@chakra-ui/react'
import React, { ComponentType } from 'react'
import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'
import { useColorModeValue } from '@/components/ui/color-mode'

import { LoadingWrapper } from '../../layout/LoadingWrapper'

export const withAuthTemplate = (
  WrappedComponent: ComponentType<unknown>,
  mode: 'login' | 'register' | 'requestInvite',
  loadingElement?: React.ReactNode,
  maxWContainer: ContainerProps['maxW'] = 'md'
) => {
  return ({ ...props }) => {
    const { t } = useTranslation()
    const content = (
      <Container maxW={maxWContainer} my={{ base: 2, sm: '50px' }}>
        <Stack align="center">
          <Heading fontSize="4xl" textAlign="center">
            {t(`signin.${mode}`)}
          </Heading>
        </Stack>
        <Stack
          bg={useColorModeValue('white', 'gray.600')}
          rounded="3xl"
          p={{ base: 4, sm: 6, md: 8 }}
          mt={{ base: 2, sm: 4 }}
          gap={{ base: 8 }}
        >
          <Flex>
            <Box m="0 auto">
              <WrappedComponent {...props} />
            </Box>
          </Flex>
        </Stack>
      </Container>
    )
    return (
      <>
        <Meta title={t(`signin.${mode}`)} />
        {loadingElement ? (
          <LoadingWrapper loadingElement={loadingElement} name="auth">
            {content}
          </LoadingWrapper>
        ) : (
          content
        )}
      </>
    )
  }
}
