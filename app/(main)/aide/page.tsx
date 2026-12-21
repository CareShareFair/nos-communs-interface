'use client'

import { clientPage } from '../../_lib/clientPage'

// Nos Communs (étude parcours, lot D) : « Par où commencer ? », page publique d'aide.
export default clientPage(() =>
  import('@/nosCommuns/aide/ParOuCommencerView').then((m) => ({
    default: m.ParOuCommencerView,
  }))
)
