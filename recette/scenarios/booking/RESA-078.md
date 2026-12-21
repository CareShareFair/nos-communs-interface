---
id: RESA-078
title: Sur téléphone, une réservation tient dans l'écran avec un seul bouton
feature: booking/lists
priority: P1
persona: marion
dimensions: { device: mobile }
estimate: 5
---

## Préconditions

Marion prête deux objets. Une réservation confirmée est terminée depuis hier sans que l'objet
ait été remis (« Retrait non enregistré ») ; une autre est terminée depuis hier, objet remis.

## Étapes

1. Se connecter en tant que Marion sur un téléphone et ouvrir « Réservations », onglet du prêteur.
2. Regarder les lignes des deux réservations.
3. Appuyer sur « Sélectionner », puis cocher la réservation.
4. Appuyer sur « Terminé ».
5. Ouvrir la réservation.

## Résultat attendu

- La ligne et la page tiennent dans la largeur de l'écran : rien ne dépasse à droite, le pied de
  page est centré.
- Chaque ligne ne montre qu'un bouton, l'étape suivante : « Matériel remis » pour la première,
  « Confirmer le retour » pour la seconde (jamais « Clôturer » à la place du retour).
- Aucune case à cocher n'apparaît avant « Sélectionner » ; après, chaque ligne a sa case et la
  barre d'actions groupées s'affiche quand une case est cochée. « Terminé » retire les cases et
  vide la sélection.
- Sur la page de la réservation, toutes les actions restent proposées ; le bouton « Fermer » s'y
  appelle « Clôturer le prêt » (« Clôturer le don » pour un don, « Clôturer la vente » pour une
  vente).
