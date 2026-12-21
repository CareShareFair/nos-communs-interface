import { useQuery } from '@apollo/client/react'
import { createListCollection } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/ui/avatar'
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@/components/ui/select'
import { BorrowerPicker_CircleMembersDocument } from '@/graphql/api/generated'

import type { BorrowerSelection } from './types'

type Props = {
  circleSlug: string
  borrower: BorrowerSelection
  onBorrowerChange: (b: BorrowerSelection) => void
  disabled?: boolean
}

export const BorrowerPickerInlineSelect = ({
  circleSlug,
  borrower,
  onBorrowerChange,
  disabled,
}: Props) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const currentUserSlug = auth?.user?.slug

  const { data } = useQuery(BorrowerPicker_CircleMembersDocument, {
    variables: { slug: circleSlug, first: 100 },
  })

  // Exclude the current user from the member list: they are represented by "self".
  const members = useMemo(() => {
    return (data?.circleMemberships?.edges ?? [])
      .map((e) => e?.node?.user)
      .filter(Boolean)
      .filter((m) => m!.slug !== currentUserSlug)
  }, [data, currentUserSlug])

  const collection = useMemo(() => {
    const selfName = auth?.user?.fullname
    return createListCollection({
      items: [
        {
          label: selfName
            ? `${selfName} (${t('pooling.show.booking.borrowerPicker.you')})`
            : t('pooling.show.booking.borrowerPicker.self'),
          value: 'self',
          avatarUrl: undefined as string | undefined,
        },
        ...members.map((m) => ({
          label: m?.fullname ?? m?.firstname ?? '',
          value: m?.id ?? '',
          avatarUrl: m?.avatar?.contentUrl ?? undefined,
        })),
      ],
    })
  }, [members, t, auth?.user?.fullname])

  const selectedValue =
    borrower.type === 'self'
      ? ['self']
      : borrower.type === 'user'
        ? [borrower.userIri]
        : []

  return (
    <SelectRoot
      collection={collection}
      size="sm"
      width="240px"
      disabled={disabled}
      value={selectedValue}
      onValueChange={(e) => {
        const val = e.value[0]
        if (!val || val === 'self') {
          onBorrowerChange({ type: 'self' })
        } else {
          const m = members.find((user) => user?.id === val)
          if (m) {
            onBorrowerChange({
              type: 'user',
              userIri: m.id,
              label: m.fullname ?? m.firstname ?? '',
              avatarUrl: m.avatar?.contentUrl,
            })
          }
        }
      }}
    >
      <SelectTrigger>
        <SelectValueText
          placeholder={t('pooling.show.booking.borrowerPicker.inlineLabel')}
        />
      </SelectTrigger>
      <SelectContent portalled>
        {collection.items.map((item) => (
          <SelectItem item={item} key={item.value}>
            {item.value !== 'self' && (
              <Avatar src={item.avatarUrl} name={item.label} size="xs" mr={2} />
            )}
            <SelectItemText>{item.label}</SelectItemText>
          </SelectItem>
        ))}
      </SelectContent>
    </SelectRoot>
  )
}
