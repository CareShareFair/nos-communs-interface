---
id: RESA-075
title: "Une réservation confirmée indique où récupérer l'objet"
feature: booking/daily
priority: P1
persona: marion
estimate: 8
---

## Préconditions

Un matériel appartenant à Cyril (pas à une communauté), avec une adresse de retrait écrite et des
« Indications pour le retrait » ; une demande de Marion en attente sur ce matériel.

## Étapes

1. Se connecter en tant que Marion et ouvrir la demande en attente.
2. Cyril accepte la demande ; Marion recharge la page.
3. Cliquer sur « Voir sur la carte (OpenStreetMap) ».
4. Ouvrir l'e-mail de confirmation reçu par Marion.
5. Cyril confirme le retour ; Marion recharge la page.

## Résultat attendu

À l'étape 1, aucun bloc « Où récupérer l'objet ». À l'étape 2, le bloc montre l'adresse, le code
postal, la ville et « Indications pour le retrait : … ». À l'étape 3, OpenStreetMap s'ouvre dans
un nouvel onglet sur cette adresse. L'e-mail de l'étape 4 ne contient pas l'adresse et renvoie à
la page de la réservation. À l'étape 5, le bloc a disparu. Pour un matériel sans adresse écrite,
le bloc dit « convenez-en dans la conversation de la réservation ».
