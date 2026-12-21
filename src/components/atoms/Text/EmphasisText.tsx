import { Box, BoxProps, Mark, Text } from '@chakra-ui/react'
import React, { ReactNode } from 'react'
import { Trans } from 'react-i18next'

type Props = {
  children: (string | ReactNode) & (string | string[] | undefined)
  color: string
  bg?: string
} & BoxProps

export const EmphasisText = ({
  children,
  color,
  bg = 'black',
  ...otherProps
}: Props) => {
  let ems = {}
  ;['yellow', 'pink', 'purple', 'blue', 'green', 'orange', 'red'].forEach(
    (item: string) => {
      ems = {
        ...ems,
        [item]: (
          // Nos Communs : un seul ton de mise en valeur, celui de la charte (plus de mots en
          // rose, bleu ou violet selon l'écran).
          <Text as="span" fontWeight={'bold'} color="brand.fg" key={item}>
            {children}
          </Text>
        ),
      }
    }
  )

  return (
    <Box as="span" display="inline-block" {...otherProps}>
      <Trans
        i18nKey={children}
        components={{
          ...ems,
          u: <Text as="u" color={color} />,
          mark: <Mark px={2} bg={bg} color={color} />,
          em: <Text as="span" color={color} />,
          xs: <Text as="span" fontSize="xs" />,
          md: <Text as="span" fontSize="md" />,
          lg: <Text as="span" fontSize="lg" />,
          xl: <Text as="span" fontSize="xl" />,
          small: <Text as="small" fontSize="md" />,
          sub: <sub />,
        }}
      />
    </Box>
  )
}
