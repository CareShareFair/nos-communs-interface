import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'
import { NewCircleWizard } from '@/components/molecules/Form/Circles/CircleForm/newCircle/NewCircleWizard'

/**
 * Full-screen community creation page, mirroring {@link NetworkNewWizardView}.
 * Auth is enforced by `authedPage` at the route level, so no user-space chrome
 * (ProfileSidebar) or community context is needed here — the wizard owns the
 * whole viewport like the network wizard.
 */
export const CommunityNew = () => {
  const { t } = useTranslation()

  return (
    <>
      <Meta title={t('communities.new.meta.title')} />
      <NewCircleWizard variant="page" />
    </>
  )
}

export const CommunityNewView = CommunityNew
