import { Box, Container, Flex, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { MaterialList } from '@/components/molecules/Material/MaterialList'
import { Pagination } from '@/components/ui/pagination'
import {
  MaterialPageInfo,
  SearchAlertFragment,
  SearchMaterialFragment,
} from '@/graphql/api/generated'
import { ListeLignes } from '@/nosCommuns/liste/LigneListe'
import { LigneObjet } from '@/nosCommuns/liste/LigneObjet'

import { CreateAlertEmptySearch } from './MaterialList/CreateAlertEmptySearch'

interface PaginatedMaterialListProps {
  materials: SearchMaterialFragment[]
  pageInfo: MaterialPageInfo
  totalCount: number
  loading: boolean
  setBeforeCursor: React.Dispatch<React.SetStateAction<string | undefined>>
  setAfterCursor: React.Dispatch<React.SetStateAction<string | undefined>>
  searchTerms: string
  alert?: SearchAlertFragment
  canShowEmptyCreateMessage?: boolean
  /**
   * Nos Communs (17 décembre 2026) : une ligne par objet au lieu des cartes (profil public, page
   * d'une communauté). `avecProprietaire` montre à qui est l'objet.
   */
  enListe?: boolean
  avecProprietaire?: boolean
}

export const PaginatedMaterialList: React.FC<PaginatedMaterialListProps> = ({
  materials,
  pageInfo,
  totalCount,
  loading,
  setBeforeCursor,
  setAfterCursor,
  alert,
  searchTerms,
  canShowEmptyCreateMessage = true,
  enListe = false,
  avecProprietaire = false,
}) => {
  const { t } = useTranslation()

  return (
    <Container maxW="8xl">
      {/* Polite live region: announces the result count to screen-reader
          users whenever a new search updates it (WCAG 4.1.3). */}
      <Text role="status" aria-live="polite" aria-atomic="true">
        {totalCount > 0 && t('pooling.index.itemsFound', { count: totalCount })}
      </Text>
      <Box>
        {pageInfo && totalCount > 0 ? (
          <>
            {(pageInfo.hasNextPage || pageInfo.hasPreviousPage) && (
              <Pagination
                pageInfo={pageInfo}
                loading={loading}
                setBeforeCursor={setBeforeCursor}
                setAfterCursor={setAfterCursor}
              />
            )}
            {enListe ? (
              <Box py={4} textAlign="start">
                <ListeLignes>
                  {materials.map((material) => (
                    <li key={material.id}>
                      <LigneObjet
                        objet={material}
                        avecProprietaire={avecProprietaire}
                      />
                    </li>
                  ))}
                </ListeLignes>
              </Box>
            ) : (
              <Flex>
                <MaterialList materials={materials} />
              </Flex>
            )}
            {(pageInfo.hasNextPage || pageInfo.hasPreviousPage) && (
              <Pagination
                pageInfo={pageInfo}
                loading={loading}
                setBeforeCursor={setBeforeCursor}
                setAfterCursor={setAfterCursor}
              />
            )}
          </>
        ) : (
          <CreateAlertEmptySearch
            searchTerms={searchTerms}
            alert={alert}
            canShowEmptyCreateMessage={canShowEmptyCreateMessage}
          />
        )}
      </Box>
    </Container>
  )
}
