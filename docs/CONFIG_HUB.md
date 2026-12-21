# Hub de configuration (networks · communities · compte) — Suivi

> Refonte UX de l'admin : remplacement de la navigation « ProfileSidebar » par un **hub de
> configuration** dédié (design « Espace Réseau Communo »), généralisé aux 3 contextes.
> Ce document est **vivant** : tenu à jour à chaque commit, et servira de **corps de la PR finale**.

## Résumé (corps de la PR)

Le design validé introduit un **espace de configuration** (pattern GitHub/Discord settings) :
sidebar propre + « Retour à l'espace », séparé de l'espace de travail (dashboard, matériels,
réservations). Concrètement :

- **Hub générique** (`src/components/templates/Hub/`) paramétré par contexte, branché via
  **route groups Next** `(hub)` / `(workspace)` — **URLs inchangées, zéro redirect**. Le hub
  est un **sous-menu à l'intérieur de l'espace** : la **ProfileSidebar (nav principale) reste
  montée** ; le hub n'ajoute qu'une colonne de sous-navigation (pas de topbar, pas de bouton
  retour).
- **Réseau** : Général (ex-Paramètres : Informations + Partage matériel), Membres (tableaux
  conservés + bandeau stats), Authentification unique (SSO, 3 états), Marque blanche
  (teaser « Bientôt »), Abonnement (extrait de Paramètres).
- **SplitButton « Paramètres »** sur le dashboard réseau (Livrable A du design).
- **Communautés du réseau** : sortie du hub → page espace de travail `/n/:slug/communities`.
- **Communauté** : hub Général / Médias / Assurance / Documents de réservation / Membres.
- **Compte** : hub Profil / Préférences.

## Décisions cadrées

1. **Migration des 3 contextes d'un coup** (choix utilisateur) via un template de hub générique.
2. **URLs conservées** — le changement de chrome passe par les route groups, pas par des
   redirects. Tous les liens existants (UserMenu, tours, e-mails) restent valides.
3. **Le hub reste sous `(main)`** : la « topbar compacte » du design est interne au hub,
   le header global est conservé (sortir `n/[slug]` de `(main)` = routes parallèles en conflit).
4. **Communautés hors hub** (choix utilisateur) → `/n/:slug/communities` (workspace).
5. **« Désactiver le réseau » hors scope** : aucun champ API (seulement `deletedAt`).
6. **SSO** : réagencement JSX uniquement — `useNetworkSsoFormBlock.ts` et
   `networkSsoFormUtils.ts` (testés) restent intacts.
7. **i18n** : réutiliser `networks.edit.sso.*` / `networks.edit.subscription.*`
   (pas de retraduction) ; nouvelles clés sous `hub.*`, `networks.settings.*`,
   `networks.communitiesPage.*`, `networks.members.stats.*`.
8. Blocks Chakra UI Pro en source (`src/components/library/application/settings/`) :
   **source d'inspiration à adapter**, pas d'import direct (ce sont des démos mockées).

## Règles de tenue

- Cocher `[ ]` → `[x]` chaque tâche au fur et à mesure.
- À chaque commit du chantier, ajouter une ligne dans la table de la phase (hash court + message).
- Documenter difficultés/décisions au fil de l'eau dans le « Journal » de chaque phase.
- Si une tâche est sautée/reportée, l'indiquer explicitement.

## Avancement global

- [x] Phase 0 — Doc de suivi
- [x] Phase 1 — Fondations + hub réseau (C1 → C7)
- [x] Phase 2 — Hub communauté
- [x] Phase 3 — Hub compte
- [x] Phase 4 — Finitions (tours, e2e, renommages)
- [x] Phase 5 — Hub en sous-menu du `inUserSpace` (retour utilisateur)

---

## Phase 1 — Fondations + hub réseau

**Statut** : ✅ terminé

- [x] C1 `refactor(subscription)` : extraire `SeatsUsageGauge`, `SubscriptionPlanCard`,
      `BillingHistoryTable`, `subscriptionFormat.ts` depuis `NetworkEditView` (zéro visuel).
- [x] C2 `feat(hub)` : template générique (`HubLayout`, `HubSidebar`, `HubTopbar`,
      `HubMobileDrawer`, `HubPage`, `HubBreadcrumb`, `hubNav.types.ts`,
      `useNetworkHubNav` + `.graphql`, `useUserHubNav`) + i18n + stories.
      _`useCommunityHubNav` reporté à la Phase 2 (écrit avec le contexte communauté sous les yeux)._
- [x] C3 `feat(networks)` : page `/n/:slug/communities` + `NetworksRoutes.Communities` + entrée ProfileSidebar.
- [x] C4 `feat(networks)` : bascule route groups `(workspace)`/`(hub)`, pages Général /
      SSO / Abonnement / Marque blanche, members déplacé, ProfileSidebar network,
      suppression `NetworkEditView.tsx`.
- [x] C5 `feat(networks)` : SplitButton dashboard (Livrable A) **+ item « Désactiver le
      réseau »** (décision utilisateur révisée : mutations existantes réutilisées via
      `NetworkDisableDialog` extrait).
- [x] C6 `feat(networks)` : stats cards Membres (+ `.graphql` + codegen).
- [x] C7 `feat(networks)` : SSO 3 états (locked / empty / configured).

| Commit     | Message                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `fe6d03b3` | docs(hub): add config hub migration tracking document                                           |
| `9c37efb1` | refactor(subscription): extract plan card, seats gauge and billing table from network edit view |
| `3ebe27f0` | chore(lint): apply prettier autofixes across the repo                                           |
| `036a51dc` | feat(hub): add generic configuration hub layout, nav hooks and i18n                             |
| `392d8aaf` | feat(networks): add workspace communities management page                                       |
| `b739403e` | feat(networks): move settings and members into the configuration hub                            |
| `45a9678e` | feat(networks): add settings split button with disable action on dashboard                      |
| `f666f78b` | feat(networks): add stats banner to network members page                                        |

**Journal** :

- `make lint` (repo entier) dépasse 5 min dans le conteneur → lint ciblé
  (`yarn eslint <paths> --fix`) par commit, et un `chore(lint)` séparé a ramassé la dette
  de formatage Prettier laissée par `feat/sso` (19 fichiers, reformatage pur).
- `make tsc` est vert (0 erreur) sur la base — la dette tsc historique est résorbée.
- C2 : détection de l'item actif par « longest prefix match » (`findActiveHubItem` + tests)
  pour que `/settings` ne masque pas `/settings/sso`. Enums de routes hub ajoutés dès C2
  (`Communities`, `SettingsSso`, `SettingsSubscription`, `SettingsWhiteLabel`) — inertes
  tant que les pages n'existent pas (C4). Compteur membres topbar :
  `networkMemberships(status_list:["ok"]).totalCount` (même source que `NetworkEditView.graphql`).
- **Correction d'analyse** : les mutations `disableNetwork` / `reactivateNetwork` existent
  bien dans l'API (utilisées par `NetworkMyNetworksActionsMenu` avec modales i18n
  `networks.disable/reactivate`). L'item « Désactiver le réseau » du SplitButton (design)
  serait donc réutilisable à faible coût — décision « hors scope v1 » prise sur une
  prémisse fausse, à re-trancher au moment de C5.
- C4 : le libellé d'entrée vers le hub reste **« Paramètres »** partout (fidèle au design :
  bouton « Paramètres », eyebrow « Configuration ») — pas de renommage des clés
  `networks.edit.title` / UserMenu. `EditFormNetworkDocument` est partagé par tous les
  FormBlocks (refetch) → `NetworkEditView.graphql` déplacé en
  `molecules/Form/Networks/EditFormNetwork.graphql`, pas supprimé. Breadcrumb du
  `MembersManagementShell` rendu optionnel (le hub a le sien). Vérifié par un spec
  Playwright ad hoc (4/4 verts, `--workers=1` requis : le dev server Turbopack recompile
  pendant les runs parallèles). Erreurs tsc résiduelles = `.next/types` stale (artefact
  local, se resynchronise au prochain dev/build — code source 0 erreur).
- C5 : « Désactiver le réseau » **réintégré** (validation utilisateur après correction de
  l'analyse). `NetworkDisableDialog` extrait (disable seul) ; le menu de « Mes réseaux »
  garde son dialog bidirectionnel disable/reactivate — mutualisation possible plus tard.
  Cache : `evict({ fieldName: 'myNetworks' })` après désactivation (listes filtrées
  serveur non patchables localement). Bouton « Voir le réseau » passé en `variant=outline`
  (le SplitButton jaune devient l'action primaire). Vérifié via spec Playwright ad hoc
  (menu, item disabled, navigation) — sans cliquer la désactivation sur la dev DB.
- C6 : le modèle de données réel définit **« sièges » = communautés** (pas membres) —
  `usedSeats = circles.length` vs `subscription.seats`, cohérent avec la page Abonnement.
  Bandeau branché **scope réseau uniquement** (pas en scope communauté) via la prop
  `headerContent` du shell. Compteurs stables et indépendants de la pagination : alias
  `activeMembersCount` / `pendingInvitationsCount` (`first: 1 { totalCount }`). Avatars =
  aperçu des 5 premiers membres de la page courante. Vérifié en runtime.
- C7 : les 3 états SSO vivent dans `NetworkSsoFormBlock` (seul endroit qui connaît
  `hasIdp` via le hook, inchangé) : `locked` géré en amont par
  `NetworkSsoSettingsView` (`hasSsoFeature` → `NetworkSsoUpsellCard`), `empty`
  (`!hasIdp && !configuring` → `NetworkSsoEmptyState` + CTA qui bascule `configuring`),
  `configured` (formulaire regroupé Identité / OIDC / Domaines / encart loginUrl+alias /
  zone de danger). Tests existants `useNetworkSsoFormBlock`/`networkSsoFormUtils`
  **22/22 verts sans modification**. État `configured` vérifié en runtime sur `vega`.
  Fichier à 312 lignes (léger dépassement du seuil 300 — acceptable, un seul écran
  cohérent ; à surveiller si extension).

---

## Phase 2 — Hub communauté

**Statut** : ✅ terminé

- [x] Route groups `c/[slug]` : `(workspace)` / `(hub)`.
- [x] 4 vues settings : Général (+ zone de danger `DeleteCircleForm`), Médias, Assurance,
      Documents de réservation ; `members` déplacé.
- [x] `useCommunitySwitcher` + `CommunityProvider` remontés dans `(hub)/layout.tsx`.
- [x] ProfileSidebar circle ; suppression `CommunityEditView.tsx` ;
      `settings/[step]` en compat → Général.

| Commit     | Message                                                           |
| ---------- | ----------------------------------------------------------------- |
| `78c59b90` | feat(communities): move community settings into configuration hub |

**Journal** :

- Layout hub communauté = `CommunityProvider` + `CommunityHubShell` : une seule query
  `EditFormCircleDocument` + `useCommunitySwitcher(data?.circle)` peuplent le
  `CommunityContext` pour toutes les pages du hub (les FormBlocks en dépendent). Évite de
  dupliquer le switcher dans chaque vue.
- `useCommunityHubNav` fait sa **propre** query légère (`CommunityHubNav.graphql` :
  name/logo/memberships.totalCount) — indépendante du contexte, robuste au timing.
- 4 vues : Général regroupe Informations + Localisation + zone de danger (`DeleteCircleForm`) ;
  Médias, Assurance, Documents de réservation sur pages dédiées (mêmes FormBlocks, mêmes clés
  i18n `communities.form.*`). `NetworkSsoEmptyState`/hub réutilisés.
- `settings/[step]` conservé (compat liens legacy) → rend Général ; les segments statiques
  (`media`/`insurance`/`booking-documents`) priment sur le dynamique dans Next.
- Test `CommunityEdit.test.tsx` (couplé au composant supprimé) **remplacé** par
  `src/hooks/__tests__/useCommunitySwitcher.test.tsx` (2 cas : switch / no-op si déjà le
  contexte) — le hook testé est inchangé. Hub communauté vérifié en runtime sur
  `getigne-collectif`.

---

## Phase 3 — Hub compte

**Statut** : ✅ terminé

- [x] `app/(main)/my/(hub)/` : profile + preferences.
- [x] Exports `MyProfilePage` / `MyPreferencesPage` (via `inContextualUserSpace`).
- [x] ProfileSidebar user → item unique « Mon compte ».

| Commit     | Message                                                     |
| ---------- | ----------------------------------------------------------- |
| `057def55` | feat(account): move profile and preferences into config hub |

**Journal** :

- `my/` n'a pas de layout partagé (chaque page se wrappe via `inUserSpace`) → route group
  `(hub)` ajouté uniquement autour de `profile`/`preferences` ; les autres `my/*` (alerts,
  lists, materials, networks, communities, bookings) restent inchangés.
- Les vues exportent `MyProfilePage`/`MyPreferencesPage` via **`inContextualUserSpace`**
  (injecte `user` sans re-rendre `UserSpaceStack`/ProfileSidebar) — le chrome vient du hub.
  L'export `inUserSpace` d'origine est conservé (encore importé ailleurs).
- ProfileSidebar : les 2 entrées Profil + Préférences (contexte perso, hors circle/network)
  fusionnées en une seule **« Mon compte »** → `UserRoutes.MyProfile` (nouvelle clé
  `menu.my.account`). Retour du hub → `/`.
- **Piège dev server** : le déplacement en route group d'**URLs préexistantes**
  (`/my/profile`, `/my/preferences`) n'a **pas** été re-dérivé par le `next dev`
  (Turbopack) en cours — il continuait de servir l'ancien `MyProfileView` (avec
  ProfileSidebar). `docker restart front-node-1` a résolu. Les sous-routes _nouvelles_
  (network/community `settings/*`) n'avaient pas ce souci. À refaire après tout
  déplacement de dossier `app/`.

---

## Phase 4 — Finitions

**Statut** : ✅ terminé

- [x] Product tours : `data-tour` préservés (dashboard : stats/period/activity/
      topCommunities/newMembers/fleet/alerts ; membres : contextSwitcher/invite/tabs).
      Le SplitButton porte `data-tour="network-dashboard-settings"` (prêt pour une future
      étape) mais **aucune étape ajoutée** — tour inchangé.
- [x] Spec e2e committé `e2e/specs/config-hub.spec.ts` (hub communauté sur la fixture
      `getigne-collectif`).
- [~] Renommage `NetworksRoutes.Edit` → `Settings` : **sauté** (churn cosmétique sur 7
  fichiers dont UserMenu, bénéfice faible ; le libellé « Paramètres » reste voulu).
- [x] Non-régression : Vitest **371/371** (65 fichiers), e2e `login` + `sso-login` **6/6**.

| Commit     | Message                                             |
| ---------- | --------------------------------------------------- |
| `675355a2` | test(hub): add community configuration hub e2e spec |

**Journal** :

- Tours produit vérifiés intacts (les `data-tour` ciblés par `buildNetworkDashboardDriveSteps`
  et `useNetworkMembersWelcomeTour` sont tous conservés dans les vues déplacées).
- Spec e2e ciblé sur le **hub communauté** (les fixtures e2e n'exposent pas de réseau ;
  `getigne-collectif` y est, Leny owner) — sélecteurs par `href`, indépendants de la langue.
- Non-régression globale verte. `make tsc` : 0 erreur de source (résidus `.next/types`
  stale uniquement, artefact local).

---

## Phase 5 — Hub en sous-menu du `inUserSpace` (retour utilisateur)

**Statut** : ✅ terminé

Retour utilisateur : le hub devait **garder la nav principale** (ProfileSidebar) et devenir
un **sous-menu** intégré, sans la topbar (« banner inutile ») ni les boutons de retour.

- [x] `HubLayout` ne rend plus de chrome plein-écran : deux colonnes légères
      (sous-menu + contenu) **à l'intérieur** de la zone de contenu de `UserSpaceStack`.
- [x] `HubTopbar` et `HubMobileDrawer` **supprimés** ; `HubSidebar` perd le bouton retour
      et devient responsive (colonne sur desktop, bande horizontale scrollable sur mobile).
- [x] Les 3 layouts `(hub)` réenveloppent `HubLayout` comme enfant d'`OutletProvider` +
      `ContextualUserSpaceLayout` → **ProfileSidebar montée** (même pattern que `(workspace)`).
- [x] Hooks de nav rendus **statiques** (les champs topbar — nom, logo, badge, compteur —
      disparaissent) → suppression des queries `NetworkHubNav.graphql` /
      `CommunityHubNav.graphql`.
- [x] `useNetworkContextSwitcher` (+ `NetworkContextSwitcher.graphql`) : switch de contexte
      sur les pages hub réseau (parité avec `useCommunitySwitcher`), sinon un deep-link
      direct laissait la ProfileSidebar sur le mauvais contexte.

| Commit     | Message                                                        |
| ---------- | -------------------------------------------------------------- |
| `3a0a39d6` | refactor(hub): render the hub as a sub-menu inside the sidebar |

**Journal** :

- La zone de contenu de `UserSpaceStack` gère déjà le padding → `HubLayout` ne rajoute ni
  Container ni topbar, juste `Flex` [sous-menu | contenu].
- **Contexte sur deep-link** : la ProfileSidebar étant pilotée par `contextIri` (localStorage),
  arriver directement sur `/n/:slug/settings` affichait l'ancien contexte. Le dashboard
  switchait déjà ; le hub communauté aussi (`useCommunitySwitcher`). Ajout de
  `useNetworkContextSwitcher` pour le réseau (l'`id` réseau = son IRI `/networks/:slug`, donc
  requête minimale juste pour le `name` d'affichage). Compte : pas de switcher (contexte
  personnel, parité avec le comportement `/my/*` préexistant).
- Test committé `config-hub.spec.ts` mis à jour : l'assertion sur le nom de la communauté
  (qui venait de la **topbar** supprimée) → valeur du champ `input[name="name"]` + présence
  de la ProfileSidebar ; timeouts élargis (le switch de contexte refetch les queries actives).
- Vérifié en runtime sur les 3 contextes (`/n/vega`, `/c/getigne-collectif`, `/my`) :
  ProfileSidebar + sous-menu coexistent, ni topbar ni bouton retour.
