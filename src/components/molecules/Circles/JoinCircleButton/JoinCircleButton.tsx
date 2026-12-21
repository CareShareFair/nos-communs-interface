import { useApolloClient, useMutation } from '@apollo/client/react'
import { Textarea } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaEnvelope } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { PrimaryButton } from '@/components/atoms/Button'
import { Heading } from '@/components/atoms/Heading'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogActionTrigger,
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTrigger,
} from '@/components/ui/dialog'
import { AskToJoinCircleButtonDocument } from '@/graphql/api/generated'

import { Props } from './types'

export const JoinCircleButton = ({ circle, ...otherProps }: Props) => {
  const { t } = useTranslation()
  const client = useApolloClient()
  const [askToJoinCircleMembership] = useMutation(
    AskToJoinCircleButtonDocument,
    {
      update() {
        refetchActiveApolloQueries(client)
      },
    }
  )
  const auth = useAuth()

  const [message, setMessage] = useState(
    t('communities.show.actions.askToJoin.modal.placeholder', {
      name: auth.user?.firstname,
      community: circle,
      context: auth.user?.gender,
    })
  )

  const join = () => {
    askToJoinCircleMembership({
      variables: {
        input: {
          circle: circle.id,
          message,
        },
      },
      onCompleted: () => {
        toast.success(t('toasts:communities.show.actions.askToJoin.success'))
      },
      onError: (error: Error) => {
        toast.error(
          t('toasts:communities.show.actions.askToJoin.error', {
            error,
          })
        )
      },
    })
  }

  return (
    <>
      <DialogRoot placement={'center'}>
        <DialogBackdrop />
        <DialogTrigger asChild>
          <PrimaryButton {...otherProps}>
            {t('communities.show.actions.askToJoin.button')}
          </PrimaryButton>
        </DialogTrigger>
        <DialogContent
          rounded={'2xl'}
          bgColor={useColorModeValue('blue.50', 'blue.900')}
        >
          <DialogHeader>
            <Heading size={'lg'}>
              {t('communities.show.actions.askToJoin.modal.title')}
            </Heading>
          </DialogHeader>
          <DialogCloseTrigger />
          <DialogBody>
            <Textarea
              rows={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </DialogBody>
          <DialogFooter>
            <DialogActionTrigger asChild>
              <PrimaryButton onClick={join}>
                <FaEnvelope />
                {t('global:send')}
              </PrimaryButton>
            </DialogActionTrigger>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )
}
