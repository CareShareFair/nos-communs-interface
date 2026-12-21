'use client'

import { DialogBackdrop } from '@chakra-ui/react'

import { useAuth } from '@/auth/useAuth'
import { NewMaterialForm } from '@/components/molecules/Form/Pooling/Material/NewMaterialForm'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogRoot,
} from '@/components/ui/dialog'
import { isPremiumPlanSlug } from '@/domain/subscription/plans'
import { CommunityShowView_CommunityQuery } from '@/graphql/api/generated'

type Props = {
  newMaterialModalIsOpen: boolean
  setNewMaterialModalIsOpen: (open: boolean) => void
  community: CommunityShowView_CommunityQuery['circle']
}

export const NewCommunityMaterialModal = ({
  newMaterialModalIsOpen,
  setNewMaterialModalIsOpen,
  community,
}: Props) => {
  const { user } = useAuth()
  // Keyed on the plan slug, not on its name: names are translated, so lowercasing them only ever
  // matched the French labels.
  const mainOwnership = isPremiumPlanSlug(
    community?.networks?.edges?.[0]?.node?.subscription?.plan?.slug
  )
    ? community?.id
    : user?.id

  return (
    <DialogRoot
      lazyMount
      open={newMaterialModalIsOpen}
      onOpenChange={(e: { open: boolean }) => setNewMaterialModalIsOpen(e.open)}
      placement="center"
    >
      <DialogBackdrop />
      <DialogContent minWidth={{ md: '3xl', lg: '5xl' }}>
        <DialogBody>
          <NewMaterialForm
            initialValues={{
              priceInCents: 0,
              name: '',
              mainOwnership,
            }}
            canChangeMainOwnership={true}
            categoryColumnSticky={false}
            circle={community?.id}
          />
        </DialogBody>
        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}
