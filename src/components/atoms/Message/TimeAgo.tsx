import { formatDistanceToNow, parseISO } from 'date-fns'
import { useTranslation } from 'react-i18next'

import { dateFnsLocaleByAppLocale } from '@/utils/date'

/**
 * Nos Communs (17 décembre 2026) : la bibliothèque timeago n'avait pas le français chargé et
 * affichait « 6 days ago ». date-fns a déjà la langue du site : « il y a 6 jours ».
 */
export const TimeAgo = ({ datetime }: { datetime: string }) => {
  const { i18n } = useTranslation()
  const date = parseISO(datetime)
  if (Number.isNaN(date.getTime())) return null

  return (
    <time dateTime={datetime} title={date.toLocaleString(i18n.language)}>
      {formatDistanceToNow(date, {
        addSuffix: true,
        locale: dateFnsLocaleByAppLocale(i18n.language),
      })}
    </time>
  )
}
