import { useTranslation } from 'react-i18next'

import { ErrorPage } from '@/components/views/ErrorPage'

/** 404 catch-all: reads title from i18n so route config stays stable (no `t()` in route arrays). */
export const NotFoundRoutePage = () => {
  const { t } = useTranslation()
  return <ErrorPage title={t('global:errors.404')} />
}
