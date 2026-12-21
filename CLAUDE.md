# CLAUDE.md

Guidance for assistants working in Communo's `front` repository.

## Acceptance scenarios

Communo's acceptance walk before each release is driven by
[Ronde](https://gitlab.com/minga-oss/ronde/ronde), which reads the scenarios
under `recette/` from this repository. They must stay true to the code, so
they change with it:

- A merge request that **adds or changes a user-visible behaviour** adds or
  updates the scenario files that describe it under
  `recette/scenarios/<module>/<ID>.md`, in the same merge request.
- A merge request that **removes a behaviour** deletes its scenario file
  (Ronde archives it and keeps its past results).
- A new module, feature, persona or dimension value goes into
  `recette/ronde.yaml` in the same merge request as the first scenario that
  uses it. A new page or component directory is added to the `paths` of the
  module it belongs to.
- A Playwright test added to `e2e/specs/` belongs to one scenario, which
  points to the spec with `automated:`. When the spec covers only part of a
  behaviour, split the scenario: the covered part is automated, the rest
  stays manual.

The format, the id prefixes and the rules are in `recette/README.md`. In
short:

- front matter: `id` (module prefix and the next free number, never reused),
  `title` (one line), `feature` (`<module>/<feature>` of `ronde.yaml`),
  `priority` (`P0` must never break, `P1` the rest, `P2` cosmetics),
  `persona` (a key of `ronde.yaml`, an account of the back's fixtures), and
  when they matter `dimensions`, `estimate` (minutes), `tickets` (Jira keys)
  and `automated`;
- body: `## Préconditions` (optional), `## Étapes` (a numbered list) and
  `## Résultat attendu`;
- keys in English, text in French, quoting the interface's French labels;
- never a password: personas carry only their login.

### Example: a new behaviour

A merge request lets a borrower cancel a single slot of a recurring booking.
It adds `recette/scenarios/booking/RESA-049.md`:

```markdown
---
id: RESA-049
title: Annuler un créneau d'une réservation récurrente ajuste le total
feature: booking/recurring
priority: P1
persona: marion
estimate: 5
tickets: [COM-xxx]
---

## Préconditions

Marion a une réservation récurrente confirmée avec plusieurs créneaux à venir.

## Étapes

1. Se connecter en tant que Marion et ouvrir la réservation, onglet « Calendrier ».
2. Sur un créneau, choisir « Annuler », saisir un motif facultatif et « Confirmer l'annulation ».

## Résultat attendu

Le créneau passe dans « Créneaux annulés » avec « Annulé par Marion » et le message
« 1 créneau retiré — total ajusté de … ».
```

### Example: a changed behaviour covered by a test

A merge request changes how the login screen remembers the last method and
updates `e2e/specs/login-providers.spec.ts`. It rewrites the `## Étapes` and
`## Résultat attendu` of `recette/scenarios/account/CPT-005.md`, which keeps
`automated: e2e/specs/login-providers.spec.ts`, so that the scenario says
exactly what the updated tests check.
