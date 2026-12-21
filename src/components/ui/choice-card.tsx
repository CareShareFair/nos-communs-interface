import { Box, RadioCard } from '@chakra-ui/react'

interface ChoiceCardProps extends RadioCard.ItemProps {
  icon: React.ReactNode
  label: string
}

export const ChoiceCard = (props: ChoiceCardProps) => {
  return (
    <RadioCard.Item
      key={props.value}
      value={props.value}
      overflow="hidden"
      flex="1"
      // Nos Communs : sans largeur minimale nulle, Firefox donne 300 px à
      // l'illustration (SVG sans largeur) et les cartes débordent sur téléphone.
      minW="0"
    >
      <RadioCard.ItemHiddenInput />
      <Box
        w="full"
        css={{ '& svg': { display: 'block', width: '100%', height: 'auto' } }}
      >
        {props.icon}
      </Box>
      {/* Nos Communs : libellé plus petit et coupé proprement sur téléphone (« Automatique »). */}
      <RadioCard.ItemControl
        p={{ base: 1.5, md: 2.5 }}
        alignItems="center"
        fontSize={{ base: 'xs', sm: 'sm' }}
        wordBreak="break-word"
      >
        {props.label}
      </RadioCard.ItemControl>
    </RadioCard.Item>
  )
}
