import { Button } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMessageSquareText } from 'react-icons/lu'

import { SupportMessageDialog } from '../operations/SupportMessageDialog'
import { useSupportMessage } from '../operations/useSupportMessage'

const noop = () => {}

/**
 * « Écrire aux gestionnaires »: one `community.message_admins` step, sent at once. Each manager
 * (owner or administrator) receives the text as an in-app announcement from the Communo team.
 */
export function CommunityMessageAction({
  communityId,
}: {
  communityId: string
}) {
  const { t } = useTranslation()
  const [writing, setWriting] = useState(false)
  const message = useSupportMessage(
    'community.message_admins',
    'communityMessage',
    noop
  )

  return (
    <>
      <Button size="xs" variant="outline" onClick={() => setWriting(true)}>
        <LuMessageSquareText aria-hidden />
        {t('admin:operations.row.community.message_admins')}
      </Button>
      <SupportMessageDialog
        textKey="admin:operations.communityMessage"
        open={writing}
        onClose={() => setWriting(false)}
        sending={message.sending}
        onSend={(text) => message.send(communityId, text)}
      />
    </>
  )
}
