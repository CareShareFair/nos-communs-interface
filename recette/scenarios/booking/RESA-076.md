---
id: RESA-076
title: Un objet rendu en avance redevient réservable tout de suite
feature: booking/return
priority: P1
persona: marion
estimate: 6
---

## Préconditions

Marion prête un objet sans liste de contrôle au retour. Une réservation confirmée court du
lundi au dimanche ; l'objet a été remis (« Matériel remis »). Nous sommes mercredi.

## Étapes

1. Se connecter en tant que Marion et ouvrir la réservation.
2. Choisir l'action de retour (proposée avant la date de fin, puisque l'objet a été remis) et confirmer.
3. Se connecter avec un autre compte membre de la même communauté et ouvrir la fiche de l'objet.
4. Choisir jeudi à samedi dans le calendrier et demander l'estimation.

## Résultat attendu

- Avant la remise, l'action de retour n'apparaît pas avant la date de fin ; après la remise, elle apparaît.
- Après le retour, jeudi à dimanche sont libres dans le calendrier de la fiche.
- L'estimation et l'envoi de la demande sont acceptés, sans message d'indisponibilité.
