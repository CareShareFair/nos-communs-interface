'use client'

import { DialogBackdrop } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { NewCircleWizard } from '@/components/molecules/Form/Circles/CircleForm/newCircle/NewCircleWizard'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogRoot,
} from '@/components/ui/dialog'
import { CommunityShowView_CommunityQuery } from '@/graphql/api/generated'

type Props = {
  newSubCommunityModalIsOpen: boolean
  setNewSubCommunityModalIsOpen: (open: boolean) => void
  community: CommunityShowView_CommunityQuery['circle']
}

export const NewSubCommunityModal = ({
  newSubCommunityModalIsOpen,
  setNewSubCommunityModalIsOpen,
  community,
}: Props) => {
  const { t } = useTranslation()
  const parentIri = community?.id

  const title = community?.name
    ? t('communities.new.subCommunity.title', { circleName: community.name })
    : undefined

  return (
    <DialogRoot
      lazyMount
      open={newSubCommunityModalIsOpen}
      onOpenChange={(e: { open: boolean }) =>
        setNewSubCommunityModalIsOpen(e.open)
      }
      placement="center"
      modal={false}
      closeOnInteractOutside={false}
    >
      <DialogBackdrop />
      <DialogContent minWidth={{ base: 'auto', md: '3xl' }} maxWidth="6xl">
        <DialogBody>
          <NewCircleWizard
            parent={parentIri}
            title={title}
            onSuccess={() => setNewSubCommunityModalIsOpen(false)}
          />
        </DialogBody>
        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}
