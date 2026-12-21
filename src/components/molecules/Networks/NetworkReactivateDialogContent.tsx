import { useTranslation } from 'react-i18next'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'

import { EmphasisText } from '@/components/atoms/Text/EmphasisText'

type NetworkReactivateDialogContentProps = {
  networkName: string
}

/**
 * Shared copy for the "reactivate network" confirmation step (warning + markdown description).
 */
export const NetworkReactivateDialogContent = ({
  networkName,
}: NetworkReactivateDialogContentProps) => {
  const { t } = useTranslation()

  return (
    <>
      <EmphasisText color="red.400">
        {t('networks.reactivate.modal.warning', {
          networkName,
        })}
      </EmphasisText>
      <br />
      <br />
      <ReactMarkdown rehypePlugins={[rehypeRaw]}>
        {t('networks.reactivate.modal.description')}
      </ReactMarkdown>
    </>
  )
}
