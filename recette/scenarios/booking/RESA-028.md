---
id: RESA-028
title: "Le propriétaire confirme le retour d'un matériel après la fin de la réservation"
feature: booking/return
priority: P1
persona: cyril
dimensions:
  role: [community-manager]
estimate: 4
---

## Préconditions

Une réservation « Confirmé » d'un matériel de Gétigné Collectif est terminée (période passée).

## Étapes

1. Se connecter en tant que Cyril, dans le contexte de Gétigné Collectif, et ouvrir la réservation.
2. Choisir « Confirmer le retour » ; remplir la checklist de restitution si elle est demandée,
   sinon répondre « Oui, l'objet est rendu » à la question « L'objet a-t-il bien été rendu ? ».

## Résultat attendu

« Confirmer le retour » n'est proposé qu'une fois la période terminée, sauf si la remise de
l'objet a été enregistrée (« Matériel remis ») : il l'est alors dès la remise (voir RESA-076). Après
confirmation, la réservation passe au statut « Retourné » et la discussion porte un message
automatique de retour.
