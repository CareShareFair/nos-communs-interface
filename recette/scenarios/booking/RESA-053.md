---
id: RESA-053
title: Le propriétaire réserve son propre matériel, confirmé directement
feature: booking/owner-decision
priority: P1
persona: leny
dimensions:
  role: [platform-admin]
  context: [personal]
estimate: 5
automated: e2e/specs/owner-booking.spec.ts
---

## Préconditions

Leny possède à titre personnel la Scie radiale à onglet, avec un tarif payant.

## Étapes

1. Se connecter en tant que Leny, en contexte personnel, et ouvrir la fiche de la Scie radiale à onglet.
2. Choisir « Réserver », puis le 20 et le 21 du mois suivant.
3. Saisir un « Prix » supérieur au prix estimé.
4. Saisir un prix inférieur, une « Note privée (facultatif) » et choisir « Confirmer la réservation ».

## Résultat attendu

Le récapitulatif ne propose pas « Envoyer ma demande » mais « Vous réservez votre propre
matériel : pas de demande à envoyer… ». Un prix supérieur au prix estimé est refusé avec « Le
prix ne peut pas dépasser le prix estimé. » et le bouton reste désactivé. Une fois confirmée,
la réservation est « Confirmée » au prix saisi, et le toast affiche « Réservation confirmée ✅ »
et « Les dates sont bloquées dans le calendrier du matériel. ».
