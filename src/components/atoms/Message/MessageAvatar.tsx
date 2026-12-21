import { Box, Image } from '@chakra-ui/react'
import React from 'react'

import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Tooltip } from '@/components/ui/tooltip'
import type { ChatBubble__MessageFragment } from '@/graphql/api/generated'

type MessageAvatarProps = {
  item: ChatBubble__MessageFragment
  bg: string
  color: string
}

/**
 * Displays the message sender avatar. When sentByCircle is set, shows circle logo
 * with user avatar superimposed. On hover, reveals the actual user who sent it.
 */
export const MessageAvatar = ({ item, bg, color }: MessageAvatarProps) => {
  const hasCircle = !!item.sentByCircle
  const circleLogo = item.sentByCircle?.logo?.contentUrl

  const circleBorderColor = useColorModeValue('#eee', '#444')
  const circleBg = useColorModeValue('white', 'gray.700')
  const userName = item.author?.fullname ?? ''
  const userAvatar = item.author?.avatar?.contentUrl

  if (!item.author) return null

  const avatarContent = (
    <Box position="relative" flexShrink={0} boxSize="40px">
      <Box
        position="relative"
        width="100%"
        height="100%"
        css={{
          '& .avatar-circle': {
            transition: 'transform 0.25s ease, opacity 0.25s ease',
          },
          '& .avatar-user': {
            transition: 'transform 0.25s ease, opacity 0.25s ease',
          },
          '&:hover .avatar-circle': {
            transform: 'scale(0.7) translate(-30%, -30%)',
            opacity: 0.4,
          },
          '&:hover .avatar-user': {
            transform: 'scale(1.2)',
            opacity: 1,
          },
        }}
      >
        {hasCircle && circleLogo ? (
          <>
            <Box
              className="avatar-circle"
              position="absolute"
              inset={0}
              borderRadius="full"
              overflow="hidden"
              zIndex={1}
              borderWidth="1px"
              borderStyle="solid"
              borderColor={circleBorderColor}
              boxShadow="lg"
              bg={circleBg}
            >
              <Image
                src={circleLogo}
                alt={item.sentByCircle?.name ?? ''}
                width="100%"
                height="100%"
                objectFit="cover"
              />
            </Box>
            <Box
              className="avatar-user"
              position="absolute"
              bottom="-2px"
              right="-2px"
              width="60%"
              height="60%"
              borderRadius="full"
              overflow="hidden"
              borderWidth="2px"
              borderColor={circleBg}
              borderStyle="solid"
              boxShadow="sm"
              zIndex={2}
              opacity={0.95}
            >
              {userAvatar ? (
                <Image
                  src={userAvatar}
                  alt={userName}
                  width="100%"
                  height="100%"
                  objectFit="cover"
                />
              ) : (
                <Box
                  width="100%"
                  height="100%"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  bg={bg}
                  color={color}
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  {userName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </Box>
              )}
            </Box>
          </>
        ) : (
          <Box width="100%" height="100%">
            <Avatar name={userName} src={userAvatar} bg={bg} color={color} />
          </Box>
        )}
      </Box>
    </Box>
  )

  if (hasCircle) {
    return (
      <Tooltip
        content={`${item.sentByCircle?.name ?? ''} (${userName})`}
        openDelay={300}
      >
        {avatarContent}
      </Tooltip>
    )
  }

  return avatarContent
}
