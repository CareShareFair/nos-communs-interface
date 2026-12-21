import { Flex, Stack, Text } from '@chakra-ui/react'
import { LuBuilding } from 'react-icons/lu'

import { Heading } from '@/components/atoms/Heading'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'

interface LoginBrandingHeaderProps {
  title: string
  subtitle?: string
  /** Network logo, when the visitor's organization has been identified. */
  logoUrl?: string | null
  /** Fallback name for the avatar when there is no logo. */
  name?: string | null
}

/**
 * Header of the login card: optional organization logo, title, subtitle.
 *
 * Shared by /login (which brands itself only once the typed address identifies a network) and
 * /login/:networkSlug (branded from its first paint), so the two never diverge.
 */
export const LoginBrandingHeader = ({
  title,
  subtitle,
  logoUrl,
  name,
}: LoginBrandingHeaderProps) => {
  const cardBg = useColorModeValue('white', 'gray.800')
  const avatarBorder = useColorModeValue('#eee', '#444')
  const showLogo = Boolean(logoUrl ?? name)

  return (
    <Stack gap={{ base: '2', md: '3' }} textAlign="center">
      {showLogo ? (
        <Flex justifyContent="center">
          {/* Falls back to the generic organization glyph, same visual language as NetworkLogo
              (which needs a GraphQL fragment this public DTO doesn't carry). */}
          <Avatar
            src={logoUrl ?? undefined}
            icon={<LuBuilding size={32} aria-hidden />}
            name={name ?? undefined}
            size="2xl"
            border={`1px solid ${avatarBorder}`}
            boxShadow="lg"
            bg={cardBg}
          />
        </Flex>
      ) : null}
      <Heading size={{ base: '2xl', md: '3xl' }}>{title}</Heading>
      {subtitle ? <Text color="fg.muted">{subtitle}</Text> : null}
    </Stack>
  )
}
