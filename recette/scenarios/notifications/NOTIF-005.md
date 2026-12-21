---
id: NOTIF-005
title: Le rappel de retour d'une réservation terminée notifie l'emprunteur et le propriétaire
feature: notifications/booking-events
priority: P1
persona: marion
dimensions:
  language: all
estimate: 5
---

## Préconditions

Marion a une réservation confirmée sur un matériel de Cyril qui s'est terminée hier, et
les rappels de retour ont été envoyés (tâche planifiée, ou
`app:notifications:send-booking-return-reminders` côté back).

## Étapes

1. Se connecter en tant que Marion et ouvrir les notifications depuis l'en-tête.
2. Se connecter en tant que Cyril et ouvrir les notifications depuis l'en-tête.

## Résultat attendu

Marion voit « Pensez à rendre … » (« Votre réservation de « … » arrive à son terme : pensez
à rendre le matériel, si ce n'est pas déjà fait. »). Cyril voit « Avez-vous récupéré … ? »
(« Marion Bernard devait vous rendre « … ». »). Aucune des deux n'affiche « Notification »
ni « Détail indisponible. », et l'étiquette de type est « Rappel de retour ».
