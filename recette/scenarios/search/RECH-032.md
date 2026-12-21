---
id: RECH-032
title: Sans adresse, les nouveautés de l'accueil le disent clairement et ne montrent pas mes objets
feature: search/entry-states
priority: P2
persona: marion
dimensions:
  flag: [new-search-on]
estimate: 3
---

## Préconditions

Le flag `new-search` est actif (chez Nos Communs : `?essai-recherche=1`). Marion est
membre d'une communauté, n'a pas d'adresse localisée sur son compte, et a elle-même
publié un objet récemment, comme un autre membre.

## Étapes

1. Se connecter en tant que Marion et ouvrir l'accueil.
2. Lire la section « Nouveautés dans vos communautés ».
3. Choisir « indiquez votre adresse ».

## Résultat attendu

- Le texte dit : « Voici les derniers objets ajoutés dans vos communautés. Pour voir aussi ceux
  près de chez vous, indiquez votre adresse. »
- L'objet de l'autre membre apparaît ; celui de Marion n'apparaît pas.
- Le lien ouvre « Mon profil », dont la rubrique « Ma localisation » précise que le point sur la
  carte peut être un peu décalé si la carte ne connaît pas le numéro de rue, et que l'adresse est
  bien enregistrée.
