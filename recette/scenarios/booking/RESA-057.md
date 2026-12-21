---
id: RESA-057
title: "Un matériel à une seule variante se choisit dans une liste de quantités"
feature: booking/variants
priority: P2
persona: marion
dimensions:
  device: all
estimate: 4
---

## Préconditions

Un matériel prêté à Marion a un seul axe de variantes (par exemple « Taille » : 3 x 3 m,
3 x 6 m, 4 x 8 m) avec du stock pour chaque valeur.

## Étapes

1. Se connecter en tant que Marion, ouvrir la fiche du matériel et choisir « Emprunter ».
2. Choisir une période, puis dans « Faites votre sélection » cliquer sur la ligne « 3 x 3 m ».
3. Sur la ligne « 3 x 6 m », appuyer deux fois sur « + », puis une fois sur « − ».
4. Saisir directement une quantité supérieure au disponible dans le champ d'une ligne.

## Résultat attendu

La sélection est une liste : une ligne par valeur avec sa photo ou sa pastille, son nom, le
nombre disponible (« 4 disponibles ») et un sélecteur « − quantité + » aligné à droite — plus
de grande case étirée sur toute la largeur. Le sous-titre dit « choisissez les quantités ».
Une ligne choisie est surlignée, la pastille d'en-tête suit le total (« 2 × … »), une valeur
sans unité libre sur la période affiche « complet » sans sélecteur, et la saisie est ramenée
au disponible. Avec deux axes (RESA-010), la grille reste inchangée.
