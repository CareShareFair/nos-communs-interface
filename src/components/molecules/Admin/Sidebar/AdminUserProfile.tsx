import { useMutation } from '@apollo/client/react'
import { Box, HStack, IconButton, Menu, Portal, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuEllipsisVertical } from 'react-icons/lu'
import { LuUserRoundCog } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/ui/avatar'
import { AdminConvertUserToFakeDocument } from '@/graphql/api/generated'

export const AdminUserProfile = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false

  const [convertToFakeUser, { loading: convertingToFake }] = useMutation(
    AdminConvertUserToFakeDocument,
    {
      onCompleted: () => {
        toast.success(
          t('admin:accountManagement.users.actions.convertToFake.selfSuccess')
        )
      },
      onError: (error) => {
        toast.error(
          t('admin:accountManagement.users.actions.convertToFake.error', {
            error: error.message,
            context: user?.gender,
          })
        )
      },
    }
  )

  if (!user) {
    return null
  }

  return (
    <HStack gap="3" justify="space-between">
      <HStack gap="3">
        <Avatar
          src={user.avatar?.contentUrl || undefined}
          name={`${user.firstname} ${user.lastname}`}
        />
        <Box>
          <Text textStyle="sm" fontWeight="medium">
            {user.firstname} {user.lastname}
          </Text>
          <Text textStyle="sm" color="fg.muted">
            {user.email}
          </Text>
        </Box>
      </HStack>
      <Menu.Root positioning={{ placement: 'bottom-end' }}>
        <Menu.Trigger asChild>
          <IconButton
            variant="ghost"
            colorPalette="gray"
            aria-label={t('admin:navigation.userMenu')}
          >
            <LuEllipsisVertical />
          </IconButton>
        </Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content>
              {isAdmin && !user.fakeUser ? (
                <Menu.Item
                  value="convert-self-to-fake"
                  onSelect={() => {
                    void convertToFakeUser({ variables: { id: user.id } })
                  }}
                  disabled={convertingToFake}
                >
                  <LuUserRoundCog />
                  {t(
                    'admin:accountManagement.users.actions.convertToFake.button'
                  )}
                </Menu.Item>
              ) : null}
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
    </HStack>
  )
}
