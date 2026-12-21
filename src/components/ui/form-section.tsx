import { Fieldset, HStack, Icon, Stack } from '@chakra-ui/react'
import { ReactNode } from 'react'
import type { IconType } from 'react-icons'

import { EmphasisText } from '@/components/atoms/Text/EmphasisText'

interface FormSectionProps {
  title: string
  description: ReactNode
  children: ReactNode
  emphasisColor?: string
  /** Optional icon beside the legend (e.g. shield for security sections). */
  legendIcon?: IconType
  legendIconColor?: string
}

export const FormSection = (props: FormSectionProps) => {
  const LegendIcon = props.legendIcon

  return (
    // Nos Communs : titre au-dessus du formulaire jusqu'aux grands écrans, puis à gauche sur un
    // tiers de la largeur ; le formulaire prend le reste (il était tassé sur 250 px).
    // Couleurs ramenées à la charte (plus de bleu, rose ou turquoise selon la section).
    <Fieldset.Root
      size="lg"
      flexDir={{ base: 'column', lg: 'row' }}
      gap={{ base: 3, lg: 8 }}
    >
      <Stack flex={{ lg: '0 0 30%' }} maxW={{ base: 'full', lg: 'sm' }}>
        <Fieldset.Legend textStyle="xl">
          <HStack gap={2} alignItems="center">
            {LegendIcon ? (
              <Icon
                as={LegendIcon}
                boxSize={6}
                color={props.legendIconColor ?? 'brand.fg'}
                flexShrink={0}
                aria-hidden
              />
            ) : null}
            <EmphasisText color="brand.fg">{props.title}</EmphasisText>
          </HStack>
        </Fieldset.Legend>
        <Fieldset.HelperText>{props.description}</Fieldset.HelperText>
      </Stack>
      <Fieldset.Content
        flex="1"
        minW={0}
        w="full"
        alignItems="stretch"
        mt={{ lg: '0' }}
      >
        {props.children}
      </Fieldset.Content>
    </Fieldset.Root>
  )
}
