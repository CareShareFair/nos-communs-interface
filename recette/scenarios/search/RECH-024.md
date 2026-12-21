---
id: RECH-024
title: "L'aperçu d'un résultat montre la description repliée et le stock par variante, sans choix de quantité"
feature: search/preview
priority: P1
persona: marion
dimensions:
  device: [desktop, mobile]
  flag: [new-search-on]
estimate: 5
---

## Préconditions

Le flag `new-search` est actif. Le « T-shirt Communo » de Gétigné Collectif a deux axes de
variantes (couleur et taille). Un matériel a une description de plus de dix lignes.

## Étapes

1. Se connecter en tant que Marion, ouvrir la recherche et cliquer sur un matériel dont la description est longue.
2. Cliquer sur « Voir plus » sous la description, puis sur « Voir moins ».
3. Ouvrir l'aperçu du « T-shirt Communo » et déplier la section « Quantité ».

## Résultat attendu

La description apparaît au-dessus de « Disponibilités », coupée après une dizaine de
lignes avec un fondu vers le bas et un lien « Voir plus ». « Voir plus » la déplie en
poussant les sections vers le bas : le pied de l'aperçu (tarif et bouton « Réserver »)
reste en place et le contenu défile dessous. « Voir moins » la replie.

La section « Quantité » est une information : aucun bouton +/− ni champ de saisie. Pour le
T-shirt, elle affiche un tableau couleur × taille avec le stock de chaque combinaison et
les totaux par ligne et par colonne ; pour un matériel sans variante, le nombre d'unités
en stock.
