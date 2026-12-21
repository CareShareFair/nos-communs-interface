# Communo's acceptance referential

This directory describes, in [Ronde](https://gitlab.com/minga-oss/ronde/ronde)'s
format, what a person checks by hand before a production release: the
acceptance walk, or _ronde_. Ronde reads it from this repository's default
branch (a ronde may pin a tag), shows it as a map of modules and features,
proposes which scenarios to replay given the merge requests since the last
release, and keeps the record of each walk.

It is not test data: every scenario here must be true of the application as
it is on the default branch. A merge request that adds or changes a
user-visible behaviour updates the scenarios that describe it, in the same
merge request (see `CLAUDE.md`, "Acceptance scenarios").

## Layout

```text
recette/
  ronde.yaml                      dimensions, modules, personas
  scenarios/<module>/<ID>.md      one scenario per file, named after its id
```

Keys are English; labels, titles and scenario text are French, like the
product.

## The manifest, `ronde.yaml`

- **dimensions**: the axes a scenario may vary on (`role`, `context`,
  `device`, `language`, `flag`) and their values. A value may name the
  `persona` that embodies it, be the `default`, or carry the PostHog `flag`
  it turns on.
- **modules**: the thirteen functional areas, each with its `features` and
  the `paths` it owns. Paths are [minimatch](https://github.com/isaacs/minimatch)
  globs relative to this repository's root; Ronde matches them against the
  files a merge request touches to tell which modules changed. Square
  brackets are a character class in minimatch, so Next's dynamic segments
  are escaped: `app/(main)/c/\[slug\]/**`. Parentheses need no escaping.
- **personas**: accounts of the back's Alice fixtures
  (`back/fixtures/ORM/**`), with their login. **Never a password**: Ronde
  refuses one here (`PERSONA_PASSWORD_IN_MANIFEST`); it is entered in Ronde,
  which seals it.

## A scenario

```markdown
---
id: RESA-047
title: Une réservation récurrente hebdomadaire en conflit propose la résolution pas à pas
feature: booking/recurring # <module>/<feature> declared in ronde.yaml
priority: P1 # P0 must never break; P1 the rest; P2 cosmetics
persona: marion # a persona key of ronde.yaml
dimensions: # only the dimensions that matter: `all` or a list
  context: [personal]
  device: [desktop]
estimate: 8 # minutes
tickets: [COM-252] # optional Jira keys
automated: e2e/specs/booking-flows.spec.ts # optional: the Playwright spec that covers it
---

## Préconditions

What must hold before starting (data, flags, environment).

## Étapes

1. One step per item.

## Résultat attendu

What the tester must observe, quoting the interface's French labels.
```

`## Preconditions`, `## Steps` and `## Expected` are accepted too. The full
format is in Ronde's design, section "Referential file format".

### Rules

- **Id**: the module's prefix and the next free number, never reused:
  `RECH` search, `RESA` booking, `INV` inventory, `PART` sharing and
  pricing, `RES` networks, `MB` white label, `CTR` contracts and signature,
  `CPT` account and SSO, `CHAT` chat, `NOTIF` notifications, `ABO`
  subscription, `ADM` administration, `COMM` communities. Changing an id
  makes a new scenario; moving the file keeps its history.
- **True today**: check the behaviour on a running stack with the fixtures
  loaded before writing it. A behaviour that does not exist yet is not
  written.
- **Automated**: `automated:` names a spec of `e2e/specs/` only when its
  tests check the scenario's expected result. When a spec covers only part
  of a behaviour, split the scenario: the covered part points to the spec,
  the rest stays manual. Ronde leaves automated scenarios out of the
  proposed walk.
- **A removed behaviour** deletes its scenario file; Ronde archives it and
  keeps its past results.

### Playwright coverage

Every test of `e2e/specs/` belongs to exactly one scenario:

| Spec                       | Tests                                                                                                     | Scenario                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `login.spec.ts`            | valid credentials · invalid credentials · authenticated home visit                                        | CPT-001 · CPT-002 · CPT-003                                             |
| `login-providers.spec.ts`  | first paint · neutral title · password badge · Google badge                                               | CPT-004 · CPT-005 (three tests)                                         |
| `sso-login.spec.ts`        | Google redirect · network SSO discovery · ProConnect button and redirect · no ProConnect without the flag | CPT-006 · CPT-007 · CPT-008 (two tests) · CPT-009                       |
| `community-search.spec.ts` | user menu to a community · results then empty state                                                       | COMM-001 · RECH-001                                                     |
| `config-hub.spec.ts`       | sidebar and sub-menu · each section                                                                       | COMM-002 (two tests)                                                    |
| `booking-flows.spec.ts`    | daily · hourly · recurring configuration                                                                  | RESA-001 · RESA-002 · RESA-003                                          |
| `booking-variants.spec.ts` | variants request · owner adjustment · borrower acceptance                                                 | RESA-010 · RESA-011 · RESA-012                                          |
| `sharing-panel.spec.ts`    | networks, pagination, server search · read-only networks                                                  | PART-001 · PART-002                                                     |
| `admin-users.spec.ts`      | filter, sort, shared link, Back (users list)                                                              | ADM-017                                                                 |
| `admin-bookings.spec.ts`   | status tile and filter · sort, preview, links · CSV export                                                | ADM-070 · ADM-071 · ADM-072                                             |
| `admin-materials.spec.ts`  | status tile and care quick filters · sort, preview, edit link · group by category · CSV export           | ADM-060 · ADM-061 · ADM-066 · ADM-062                                   |
| `admin-palette.spec.ts`    | Ctrl+K · double-Shift u · double-Shift x · record search · `?` help · list keys (two tests)               | ADM-029 · ADM-014 (two tests) · ADM-034 · ADM-030 · ADM-031 (two tests) |

## Checking the referential

Ronde validates every file on each sync and lists the problems on its
Scenarios screen; a broken file never blocks the others. Without a forge
connection, upload the directory as a zip with a product upload key:

```bash
(cd recette && zip -r ../recette.zip .)
curl -fsS -X POST -H "authorization: Bearer $RONDE_UPLOAD_KEY" \
  -H 'content-type: application/zip' \
  --data-binary @recette.zip "$RONDE_API_URL/sync/upload/$RONDE_PRODUCT_ID"
```

The answer is the sync run, with its `issues`.

From a Ronde checkout, `api/scripts/referential-check.ts <recette> <repo
root>` runs the same validation without a database and prints
`recette: N scenarios (M automated), K issues`.
