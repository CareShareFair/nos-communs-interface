import { ACTIVE_BOOKING_STATUSES } from '@/utils/booking/bookingStatus'

/*
 * Nos Communs (14 décembre 2026), étude parcours, lot C1 (vitesse) : la fiche d'un objet ne
 * demande plus que les réservations en cours (en attente, contre-proposition, confirmée).
 * Avant, elle chargeait aussi tout l'historique des prêts rendus, chacun avec les photos de
 * l'objet, ses périodes et ses disponibilités recalculées par l'API : plus un objet avait été
 * prêté, plus sa fiche était lente. C'est juste depuis que l'API ne bloque plus les jours d'un
 * prêt rendu (objet rendu en avance réservable tout de suite, décision du 14 décembre) : le
 * calendrier et l'API comptent les mêmes réservations. L'historique reste dans « Mes
 * réservations ».
 *
 * Les requêtes `showMaterial` de la fiche, du préchargement au survol, de l'aperçu de la
 * recherche et des rechargements après une action utilisent cette même liste : Apollo range la
 * réponse selon ses variables, et une liste différente referait la requête.
 */
export const STATUTS_FICHE_OBJET: string[] = [...ACTIVE_BOOKING_STATUSES]
