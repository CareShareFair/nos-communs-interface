import { Box, type BoxProps } from '@chakra-ui/react'

/**
 * A variant value's colour badge (COM-247), decorative: the value's label
 * always sits next to it.
 */
export function VariantColorDot({
  color,
  ...rest
}: { color: string } & BoxProps) {
  return (
    <Box
      as="span"
      aria-hidden
      display="inline-block"
      flexShrink={0}
      boxSize="2.5"
      borderRadius="full"
      borderWidth="1px"
      borderColor="border.emphasized"
      style={{ backgroundColor: color }}
      {...rest}
    />
  )
}
