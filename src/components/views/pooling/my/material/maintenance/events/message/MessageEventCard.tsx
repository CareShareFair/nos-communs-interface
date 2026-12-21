import { useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Container,
  Flex,
  HStack,
  Link,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { Avatar } from '@/components/ui/avatar'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  MaterialMaintenanceLogBook_EventMessageDocument,
  MaterialMaintenanceLogBookDocument,
  MessageEvent_DeleteDocument,
  UpdateMessageEventCardDocument,
} from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale, formatOptionalDate } from '@/utils/date'

interface MessageEventCardProps {
  eventId: string
}

export const MessageEventCard: React.FC<MessageEventCardProps> = ({
  eventId,
}) => {
  const { t, i18n } = useTranslation()
  const locale = dateFnsLocaleByAppLocale(i18n.language)
  const { data, loading } = useQuery(
    MaterialMaintenanceLogBook_EventMessageDocument,
    {
      variables: { id: eventId },
    }
  )
  const [updateMessageEvent] = useMutation(UpdateMessageEventCardDocument)
  const [deleteMessageEvent] = useMutation(MessageEvent_DeleteDocument)

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [editedMessage, setEditedMessage] = useState('')

  if (loading || !data?.messageEvent) {
    return null
  }
  const event = data.messageEvent

  const handleSubmit = async () => {
    try {
      await updateMessageEvent({
        variables: {
          input: {
            id: eventId,
            message: editedMessage,
          },
        },
      })
      setIsEditOpen(false)
      toast.success(t('toasts:pooling.logBook.events.message.edit.success'))
    } catch {
      toast.error(t('toasts:pooling.logBook.events.message.edit.error'))
    }
  }

  const handleDelete = async () => {
    try {
      await deleteMessageEvent({
        variables: {
          input: {
            id: eventId,
          },
        },
        refetchQueries: [
          {
            query: MaterialMaintenanceLogBookDocument,
            variables: {
              id: event.material.id,
            },
          },
        ],
      })
      setIsDeleteOpen(false)
      toast.success(t('toasts:pooling.logBook.events.message.delete.success'))
    } catch {
      toast.error(t('toasts:pooling.logBook.events.message.delete.error'))
    }
  }

  const menuItems = [
    {
      key: 'edit',
      component: (
        <Button
          variant="ghost"
          size="sm"
          w="100%"
          justifyContent="flex-start"
          onClick={() => {
            setEditedMessage(event.message || '')
            setIsEditOpen(true)
          }}
        >
          {t('pooling.logBook.events.actions.edit')}
        </Button>
      ),
    },
    {
      key: 'delete',
      component: (
        <Button
          variant="ghost"
          size="sm"
          w="100%"
          justifyContent="flex-start"
          color="red.500"
          onClick={() => setIsDeleteOpen(true)}
        >
          {t('pooling.logBook.events.actions.delete')}
        </Button>
      ),
    },
  ]

  return (
    <>
      <Box pos="relative">
        <Box
          pos="absolute"
          width="2px"
          left="8"
          top="12"
          bottom="0"
          bg="border"
        />
        <Flex gap="2" ps="4" pt="2" as="article" tabIndex={-1}>
          <Avatar
            name={`${event.author?.firstname} ${event.author?.lastname}`}
            src={event.author?.avatar?.contentUrl}
          />
          <Stack>
            <Box bg="bg.muted" rounded="l3" py="4" px="4">
              <Text textStyle="sm" fontWeight="semibold">
                {`${event.author?.firstname} ${event.author?.lastname}`}
              </Text>
              <Text textStyle="sm" color="fg.muted">
                {event.message}
              </Text>
            </Box>
            <HStack fontWeight="semibold" textStyle="xs" ps="2">
              <Text color="fg.muted">
                {formatOptionalDate(
                  event.createdAt,
                  t('global:dateWithTimeFormat'),
                  { locale }
                ).replace(/h00$/, 'h')}
              </Text>
              <Link color="fg.muted">
                {t('pooling.logBook.events.message.like')}
              </Link>
            </HStack>
          </Stack>
        </Flex>
      </Box>

      <DialogRoot
        placement="center"
        open={isEditOpen}
        onOpenChange={({ open }) => setIsEditOpen(open)}
      >
        <DialogContent portalled backdrop>
          <DialogHeader>
            {t('pooling.logBook.events.message.edit.label')}
          </DialogHeader>
          <DialogBody>
            <Textarea
              value={editedMessage}
              onChange={(e) => setEditedMessage(e.target.value)}
              placeholder={t('pooling.logBook.events.message.edit.placeholder')}
              size="sm"
              rows={10}
            />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" mr={3} onClick={() => setIsEditOpen(false)}>
              {t('global:cancel')}
            </Button>
            <Button colorScheme="blue" onClick={handleSubmit}>
              {t('global:save')}
            </Button>
          </DialogFooter>
          <DialogCloseTrigger />
        </DialogContent>
      </DialogRoot>

      <DialogRoot
        open={isDeleteOpen}
        onOpenChange={({ open }) => setIsDeleteOpen(open)}
      >
        <DialogContent portalled backdrop>
          <DialogHeader>
            {t('pooling.logBook.events.message.delete.label')}
          </DialogHeader>
          <DialogBody>
            <Text>
              {t('pooling.logBook.events.message.delete.description')}
            </Text>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="ghost"
              mr={3}
              onClick={() => setIsDeleteOpen(false)}
            >
              {t('global:cancel')}
            </Button>
            <Button colorScheme="red" onClick={handleDelete}>
              {t('global:delete')}
            </Button>
          </DialogFooter>
          <DialogCloseTrigger />
        </DialogContent>
      </DialogRoot>
    </>
  )
}
