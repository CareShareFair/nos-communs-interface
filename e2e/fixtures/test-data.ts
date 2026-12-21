/**
 * Single source of truth for the entities seeded by the back fixtures
 * (`back/fixtures/ORM/*.yaml`, loaded via `/fixtures/reload`).
 *
 * Specs must reference values from here instead of hard-coding display strings.
 * When a fixture changes, this file is the ONLY place to update — no spec churn.
 *
 * Keep this in sync with the YAML. If you add a journey that relies on a new
 * fixture entity, add it here first.
 */

export const testData = {
  /** Primary test user — admin/owner, member of Gétigné Collectif. */
  users: {
    leny: {
      email: 'leny@communo.app',
      password: 'password',
      firstname: 'Leny',
      lastname: 'Bernard',
      gender: 'male',
    },
    /** A plain member, useful for non-admin journeys. */
    marion: {
      email: 'marion@bernard.host',
      password: 'password',
      firstname: 'Marion',
      lastname: 'Bernard',
      gender: 'female',
    },
  },

  communities: {
    /** Leny is the owner of this one — safe for admin/member journeys. */
    getigneCollectif: {
      name: 'Gétigné Collectif',
      slug: 'getigne-collectif',
      city: 'Gétigné',
      website: 'https://getigne-collectif.fr',
    },
  },

  /** Materials owned by Gétigné Collectif (circle-owned → recurring available). */
  materials: {
    /** Meeting room — bookable on every period type (hour/day/weekend/week). */
    salleMimosas: {
      slug: 'salle-de-reunion-des-mimosas',
      name: 'Salle de réunion des mimosas',
    },
    /** Folding chairs — hourly + daily, instance-managed (30 units). */
    chaisePliante: { slug: 'chaise-pliante', name: 'Chaise pliante' },
    /** Citroën C4 Picasso — now also has an hourly rate. */
    vehiculeC4: { slug: 'vehicule-5-places', name: 'Véhicule 5 places' },
    /**
     * T-shirt Communo — variant-lines fixture (COM-247): two axes (Couleur,
     * Taille), 8 instances across 3 combinations (Jaune·M ×4, Rouge·L ×2, Rouge·M ×2).
     */
    tshirt: {
      slug: 't-shirt-communo',
      name: 'T-shirt Communo',
      combinations: ['Jaune · M', 'Rouge · L', 'Rouge · M'],
    },
  },
} as const

export type TestUser = (typeof testData.users)[keyof typeof testData.users]
