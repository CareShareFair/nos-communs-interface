import { useQuery } from '@apollo/client/react'
import { Box, Flex } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { StatusColorPalette } from '@/components/atoms/Badge/Material/StatusBadge'
import { Avatar } from '@/components/ui/avatar'
import { Tag } from '@/components/ui/tag'
import { MaterialMaintenanceLogBook_EventStatusDocument } from '@/graphql/api/generated'

interface StatusEventCardProps {
  eventId: string
}
type AvailableStatus = 'published' | 'draft' | 'paused'

export const StatusEventCard: React.FC<StatusEventCardProps> = ({
  eventId,
}) => {
  const { data, loading } = useQuery(
    MaterialMaintenanceLogBook_EventStatusDocument,
    {
      variables: { id: eventId },
    }
  )

  const { t } = useTranslation()

  if (loading || !data?.statusEvent) {
    return null
  }

  const event = data.statusEvent

  return (
    <Box p={4} mb={4} borderWidth="1px" borderRadius="lg">
      <Flex gap={3} align="center">
        {event.changedBy && (
          <Avatar
            src={event.changedBy.avatar?.contentUrl}
            title={`${event.changedBy.firstname} ${event.changedBy.lastname}`}
          />
        )}
        <Tag
          colorPalette={
            StatusColorPalette[event.previousStatus as AvailableStatus]
          }
        >
          {t(`pooling.logBook.events.status.${event.previousStatus}`)}
        </Tag>{' '}
        ➡
        <Tag
          colorPalette={StatusColorPalette[event.newStatus as AvailableStatus]}
        >
          {t(`pooling.logBook.events.status.${event.newStatus}`)}
        </Tag>
      </Flex>
    </Box>
  )
}
