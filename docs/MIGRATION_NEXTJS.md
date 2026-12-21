# Migration Next.js App Router — Suivi

> Migration React Router v7 → Next.js App Router. Lift-and-shift **client-only**, Chakra UI v3 conservé.
> Ce document est **vivant** : tenu à jour à chaque session/commit, et servira de **corps de la PR finale**.
>
> **Note de cadrage** : il n'existe **pas** de sous-dossier `front/` — ce dépôt (`communo`) _est_ l'app
> front-end. Tous les chemins `front/...` de l'EPIC d'origine correspondent à la racine du dépôt.
> Le projet `web/` (shadcn/Tailwind) n'est pas présent dans ce checkout : hors scope, rien à faire.

## Résumé (corps de la MR)

Migration **React Router v7 (SPA Vite) → Next.js 16 App Router**, en _lift-and-shift client-only_ (Chakra UI v3 conservé, Apollo/OIDC/Zustand restent client). Toutes les routes RR sont portées sous `app/` ; Vite est retiré **comme builder d'app** (conservé uniquement pour Vitest + Storybook).

**Réalisé (It. 0 → 9 base)** :

- **Socle** Next 16 (**Turbopack**), `app/layout.tsx`/`providers.tsx` ; SVG servis depuis `public/` (par URL).
- **Abstraction `@/routing`** : alias par bundler (react-router sous Vite/Vitest, `next/navigation` sous Next) → mêmes sources, **tests Vitest inchangés**. `@/config/env` dual-mode (`VITE_*`/`NEXT_PUBLIC_*`). Codemods (env ×43, routing ×203).
- **Helpers** : `clientPage`/`authedPage` (`ssr:false` + `RequireAuth`), bridge `<Outlet/>`, shim `useRouteLoaderData`, guards contextuels.
- **Routes** : marketing, accès (login/register/callback OIDC, `?from=`), `/my/*`, `/pooling/*`, circles & networks + **espaces contextuels `c/[slug]`/`n/[slug]`**, admin, subscribe, user, 404.
- **Services** : Sentry (`instrumentation-client.ts`), PostHog pageviews, web-vitals.
- **Build** : Vite app supprimé ; `error.tsx`/`global-error.tsx` ; scripts/Docker → Next ; `vitest.config.ts`. `next build` ne gate pas tsc/lint (gates CI séparés).
- **SEO** : metadata (OG/twitter), `robots.ts`, `sitemap.ts`.

**Validé en local** : `make test` ✅ **254/254** ; `next build` compile ✅ ; `make tsc` = dette **préexistante** (~339, hors migration, **0 régression**).

**Reste (itératif, post-prod)** : `/library/*`, `generateMetadata` dynamique + vrai SSR/RSC (Apollo SSR, i18n SSR) en levant la grille client-only ; déploiement ; Playwright (déjà fragile avant migration).

## Décisions cadrées

1. **Chakra UI v3 conservé** — migration de _routing_, pas de _design_.
2. **Lift-and-shift client-only d'abord** — tout en `'use client'` ; Apollo/OIDC/Zustand restent client. SSR/RSC adopté _après_, page par page (It. 9).
3. **App Next à la racine** (`app/`). Le builder d'app Vite est retiré (It. 8) ; **Vite reste l'outillage de Vitest + Storybook**. On conserve l'historique git.
4. Pas de réécriture data/auth en phase 1.
5. **Redirect-after-login** : remplacer `<Navigate state={{ from }}>` (React Router) par un **query param `?from=<url>`** (sans état, partageable, survit au reload). Implémenté en It. 3.
6. **SVG** : servis depuis `public/` et référencés par URL (`<img src="/illustrations/…">`). **Pas de svgr**, **pas de règle bundler** (l'unique `import x from './x.svg'` a été déplacé dans `public/`). Build sur **Turbopack** (défaut Next 16).

## Règles de tenue

- Cocher `[ ]` → `[x]` chaque tâche au fur et à mesure.
- À chaque commit lié à la migration, ajouter une ligne dans la table de l'itération (hash court + message conventional-commit).
- Documenter au fil de l'eau toute difficulté/décision dans le « Journal » de l'itération.
- Le document reflète la réalité : si une tâche est sautée/reportée, l'indiquer explicitement.

## Avancement global

- [x] It. 0 — Socle Next.js
- [x] It. 1 — Codemod env + abstraction routing
- [x] It. 2 — Layouts, guards & loaders
- [ ] It. 3 — Routes publiques & accès (home + accès faits ; /library/\* restant)
- [x] It. 4 — Espace utilisateur & Pooling
- [x] It. 5 — Circles & Networks
- [x] It. 6 — Admin / Subscription / Social
- [x] It. 7 — Services transverses
- [x] It. 8 — Bascule build (Turbopack ; `next build` + `make test` verts en local)
- [~] It. 9 — SEO de base fait ; SSR/RSC profond itératif
- [~] It. 10 — Nettoyage post-migration (deps mortes retirées ; reste : dette tsc, /library, SSR profond)

## État des lieux vérifié (références)

- React **19.2.7** → Next 16 compatible. Next **16.2.9** installé.
- tsconfig paths : **`@/*`, `@utils/*` uniquement** (`@components` : 0 usage). `src/theme` importé en bare (via `baseUrl: "."`).
- **Collision app-dir** : `src/app/` (RootShell.tsx, createAppRouter.tsx) existe ; Next n'utilise `src/app` que si la racine `app/` est absente. La racine `app/` existant, `src/app` est ignoré par Next (conservé pour Vite).
- `import.meta.env` : ~96 occurrences / ~45 fichiers ; **28** variables `VITE_*`. `.env` contient aussi des **secrets non publics** (`SENTRY_AUTH_TOKEN`, `CHAKRA_PRO_API_KEY`, `SENTRY_ORG_ID`, `CROWDIN_API_TOKEN`…) → **ne pas** préfixer `NEXT_PUBLIC_`. `import.meta.env.DEV/PROD/MODE` (~12) → `process.env.NODE_ENV`. 2 `process.env.NODE_ENV` parasites dans `importManager.ts`.
- `useSearchParams` en **écriture : 7 fichiers** :
  - `src/components/views/pooling/my/material/maintenance/MaterialMaintenanceLogBookView.tsx`
  - `src/components/views/pooling/my/material/MyMaterialsView.tsx`
  - `src/components/views/networks/my/useNetworkMembersWelcomeTour.ts`
  - `src/components/views/networks/my/NetworkCircleJoinInvitationDialog.tsx`
  - `src/components/views/circles/my/CommunityMembersView.tsx`
  - `src/components/views/circles/JoinCommunityInvitationDialog.tsx`
  - `src/components/molecules/Form/Pooling/Material/MaterialOptionsMaterialForm/hooks/useMaterialOptionsMaterialForm.ts`
- `location.state` : uniquement le flux redirect-after-login (`src/auth/RequireAuth.tsx` → `src/components/molecules/Form/AccountManagement/Login/loginForm.tsx`).
- Tests : `make tsc`, `make lint-check`, `make test` (52 specs Vitest). Playwright via **`make playwright` / `make playwright_test`** (pas de `make e2e-local`). Sentry org `letscommuno`, projet `front`.

---

## Itération 0 — Socle Next.js

**Statut** : ✅ terminé

### Tâches

- [x] `next` ajouté (16.2.9) + scripts (`dev`/`build`/`start` → Next, voir It. 8)
- [x] `next.config.ts` — _finalisé en It. 8_ : Turbopack, `turbopack.resolveAlias` pour `@/routing`, `typescript.ignoreBuildErrors`. (La 1re version webpack + SVG `asset/resource` a été remplacée.)
- [x] `app/layout.tsx` (Server Component : `<html lang="fr">/<body>`, global SCSS + toastify CSS, metadata depuis `index.html`, `suppressHydrationWarning` pour next-themes)
- [x] `app/providers.tsx` (`'use client'`) — arbre de providers (voir périmètre ci-dessous)
- [x] `app/page.tsx` — placeholder (Chakra stylé, toggle color mode, langue i18n)
- [x] `public/` réutilisé tel quel (déjà à la racine — **pas de déplacement**)
- [x] `next dev` boote la page placeholder sans erreur console / hydration warning

### Périmètre du provider tree en It. 0 (et reports assumés)

`app/providers.tsx` monte : `CookiesProvider` → (`PostHogProvider`) → `ChakraProvider` → `SwitchContextProvider` → `I18nextProvider` → `DevProfilerProvider`.

**Reportés** (dépendances incompatibles avec It. 0, à câbler dans l'arbre ensuite) :

- `ApolloProvider` (`src/apollo/main/client.ts`) lit `import.meta.env` (`VITE_API_URL`, `MODE`) → crash au chargement sous Next. **Câblé en It. 1** après le codemod env.
- `AuthProvider` (`useNavigate`) et `ScrollToTop` (`useLocation`) dépendent du contexte react-router → inexistant sous Next. **Câblés en It. 1/2** via la couche `src/routing/`.

### Commits

| Hash       | Message                                                                     |
| ---------- | --------------------------------------------------------------------------- |
| `a934cd5d` | chore(next): scaffold App Router foundation (it.0) + migration tracking doc |

### Journal (difficultés & décisions)

- **Pas de dossier `front/`** : la racine du dépôt est l'app. Doc placée en `docs/MIGRATION_NEXTJS.md`.
- **`import.meta.env` bloque Apollo** : tout module lu au chargement et touchant `import.meta.env` casse sous Next (non défini). Apollo est donc reporté en It. 1, lié au codemod env. Théme + traductions vérifiés _sans_ `import.meta.env` → montables dès It. 0.
- **react-router dans le provider tree** : `AuthProvider`/`ScrollToTop` reportés (besoin de `@/routing`).
- **SVG** : `@svgr/webpack` aurait cassé les `<img src={svg}>` (export par défaut = composant). Choix : `asset/resource` (URL string) + Next épinglé sur webpack pour It. 0 (et plus simple pour `@sentry/nextjs` en It. 7). Règle ajoutée dans `next.config.ts` : on exclut `.svg` du `next-image-loader` puis on le ré-émet en `asset/resource`.
- **Cohabitation Vite/Next** : `index.html`, `src/index.tsx`, `vite.config.mjs`, `src/app/*` intacts. `node_modules` ajouté à `.git/info/exclude` localement.
- **Sandbox** : install via npm (`--legacy-peer-deps`) car yarn 4.9.1 indisponible (téléchargement corepack bloqué). `xlsx` (CDN sheetjs) bloqué par la politique réseau → **non commité** ; à installer en local avec yarn. `package.json` conserve l'entrée `xlsx` d'origine.

---

## Itération 1 — Codemod variables d'env + abstraction routing

**Statut** : ✅ terminé (infra livrée + vérifiée sous `next dev` ; reste 2 broutilles, voir plus bas)

### Tâches

- [x] `src/config/env.ts` exposant les variables typées (publiques uniquement), **dual-mode** : branche Vite (`import.meta.env.VITE_*`) sous Vite/**Vitest**, branche Next (`process.env.NEXT_PUBLIC_*`) sous Next. Builders lazy → la branche inactive n'est jamais évaluée. Aussi `isDev`/`isProd`/`mode`.
- [x] `.env` : ajout des miroirs `NEXT_PUBLIC_*` des 18 vars publiques présentes (les `VITE_*` restent pour Vite ; secrets non exposés).
- [x] Codemod `import.meta.env.VITE_X` → `env.X` ; `DEV`→`isDev`, `PROD`→`isProd`, `MODE`→`mode` (**43 fichiers**, import `@/config/env` injecté + tri eslint). Exclus : `src/config/env.ts`, `src/serviceWorker.ts` (BASE_URL, Vite-only, supprimé It. 7).
- [x] Couche `src/routing/` : **`index.ts`** (re-export react-router, drop-in Vite/Vitest) + **`index.next.tsx`** (réimplémentation sur `next/navigation`/`next/link` : `useNavigate`, `useParams`, `useSearchParams` [setter reconstruit via `router.push`], `useLocation`, `Link`, `Navigate`, `Outlet` no-op ; re-export des fns pures/types). Alias `@/routing` → `index.next.tsx` dans `next.config.ts` (Next uniquement). `NavLink` non utilisé → omis.
- [x] Codemod imports `from 'react-router'` → `from '@/routing'` (**203 fichiers** ; exclus : `src/routing/*`, `src/app/*` & `src/index.tsx` Vite-only). `tsc` inchangé → `@/routing` couvre toute la surface d'API utilisée.
- [x] Câbler **tout l'arbre** dans `app/providers.tsx` : `ApolloProvider`, `AuthProvider`, `SwitchContextProvider`, `I18nextProvider`, `DevProfilerProvider`, `ScrollToTop`, widget `<DevProfiler />` (tous via `@/routing` + `@/config/env`).
- [ ] (mineur) Implémenter `useRouteLoaderData`/`useRouteError` côté Next (utilisés par `NetworkDashboardView`/`RouteErrorPage`, non encore migrés sous Next) ; nettoyer les 2 `process.env.NODE_ENV` de `importManager.ts`. Traité lors des migrations de routes concernées (It. 5 / It. 8).
- **Cas particuliers** (`setSearchParams` ×7, `location.state`→`?from=`) : traités lors des migrations de routes (It. 3+).

### Commits

| Hash       | Message                                                                 |
| ---------- | ----------------------------------------------------------------------- |
| `93b5af54` | feat(next): env abstraction (dual-mode) + routing layer + Apollo wiring |
| `424961fb` | feat(next): react-router→@/routing codemod (203) + full provider tree   |

### Journal

- **Tension cohabitation résolue** : les sources `src/` sont partagées entre Vite (react-router) et Next (next/navigation). Solution = **alias par bundler** : `@/routing` → `src/routing/index.ts` (re-export react-router) sous Vite/Vitest/tsc, et → `src/routing/index.next.tsx` (impl. next/navigation) sous Next via `next.config.ts`. Aucune détection runtime, pas de cross-bundling. **Vitest étant propulsé par Vite**, les 8 tests à `MemoryRouter` restent verts sans modification.
- **env.ts dual-mode** : `import.meta.env` n'existe que sous Vite/Vitest (undefined sous Next). Branche choisie une fois au chargement ; builders lazy pour ne jamais évaluer la branche inactive (évite `undefined.VITE_X` sous Next et `process is not defined` sous Vite). Accès statiques des deux côtés pour l'inlining des bundlers.
- **Cascade Apollo** : `client.ts` importe transitivement `devGraphqlLink`, `serviceReachabilityMonitor`, la chaîne `keycloak*` — tous lisent `import.meta.env` au chargement → le codemod env était requis avant de câbler Apollo sous Next.
- **Vérifié** : `next dev` boote (`GET /` → 200) avec **tout l'arbre de providers monté** (Apollo + Auth + SwitchContext + i18n + DevProfiler + ScrollToTop), **zéro** erreur compile/console — la résolution `@/routing`→`next/navigation` fonctionne (sinon `AuthProvider.useNavigate`/`ScrollToTop.useLocation` auraient jeté « must be used within Router »). `tsc` **clean non-incrémental** = **339** avant comme après le codemod routing → **0 régression** (le flottement 339↔348 venait du cache `.tsbuildinfo`). eslint `--max-warnings 0` + prettier OK.
- **Limite sandbox** : Vite/Vitest non exécutables ici (yarn 4 + CDN xlsx bloqués). Le design dual-mode préserve leur comportement (sous Vite/Vitest `@/routing` ≡ react-router), mais **`make test`/`make tsc`/build Vite restent à valider en local**.
- **Piège** : un glob `app/**/layout.tsx` dans un commentaire JSDoc contient `*/` et ferme le bloc → reformulé (2 occurrences dans `index.next.tsx`).

---

## Itération 2 — Layouts, guards & loaders

**Statut** : ✅ terminé (infra + 1re route de référence vérifiées sous `next dev`)

### Tâches

- [x] `RequireAuth` (`src/auth/RequireAuth.tsx`) déjà via `@/routing` (codemod It. 1) ; `<Navigate>`/`useLocation`/`useNavigate` résolus sur `next/navigation` sous Next → compatible sans modification.
- [x] Loaders contextuels → **composants-guards client** : `src/auth/guards/CommunityContextualGuard.tsx` & `NetworkContextualGuard.tsx`. Même logique que les `clientLoader` (`ensureOidcUserFreshForApi` → `isGranted` → rendu), `FullScreenLoader` pendant la résolution, redirection via `useNavigate(..., { replace })` au lieu du `redirect()` react-router. Réutilisent `grantForCommunityContextualPath` (désormais exporté), `requireAuthGrants`, `isGranted`. Branchés dans `app/c|n/[slug]/layout.tsx` en It. 5.
- [x] Helper frontière `ssr:false` : `app/_lib/clientPage.tsx` (`dynamic(loader, { ssr:false, loading: FullScreenLoader })`). Bridge `<Outlet/>`→App Router via `src/routing/outlet.tsx` (`OutletProvider` + `NextOutlet`), exporté par `@/routing` (les deux bundlers).
- [x] **Route de référence** (début It. 3) : `app/(marketing)/layout.tsx` monte `Layout` (header/footer) en alimentant son `<Outlet/>` via `OutletProvider` ; pages `app/(marketing)/{contact,team,pricing,contribute,donate}/page.tsx` rendent les vues existantes via `clientPage`.

### Commits

| Hash       | Message                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `bbff78dd` | feat(next): client route boundary + Outlet bridge + contextual guards + marketing routes (it.2) |

### Journal

- **Bridge `<Outlet/>`** : `Layout` (partagé) rend `<Outlet/>` de `@/routing`. Sous Vite = `<Outlet/>` react-router (via `RouterProvider`) ; sous Next = `NextOutlet` qui lit un contexte alimenté par `OutletProvider` dans `app/(marketing)/layout.tsx`. `OutletProvider` exporté aussi par `index.ts` (no-op côté Vite) pour la compat `tsc`.
- **`clientPage` (ssr:false)** : charge la vue uniquement côté client → le module n'est jamais importé/rendu au SSR (évite les accès `window` au top-level des vues). Combiné à la grille client-only des providers. Variance de props de `next/dynamic` contournée (vues sans props) via signature `ComponentType<any>` localisée.
- **Guards** : dérivés 1:1 des `clientLoader` ; le `redirect()` (qui _throw_ une `Response` react-router) devient une navigation client `replace`. Non encore montés (attendent les layouts `c/[slug]`/`n/[slug]` en It. 5) — vérifiés par `tsc`.
- **Vérifié** : `next dev` → `/contact`, `/team`, `/pricing`, `/contribute`, `/donate` **HTTP 200**, zéro erreur compile/`@/routing`/`Outlet` — le pattern layout→`Layout`→`OutletProvider`→`clientPage(view)` fonctionne bout-en-bout. `tsc` clean non-incrémental **339 = baseline** (0 régression). eslint `--max-warnings 0` + prettier OK sur les fichiers It. 2.
- **Reporté** : migration de `/` (HomeView a une logique de redirection non-auth → site marketing à porter), des sous-routes `/library/*`, et des routes auth (`/login`, `/auth/callback`…) → It. 3.

---

## Itération 3 — Routes publiques & accès

**Statut** : 🟡 en cours (home + toutes les routes d'accès livrées & servies en 200 ; `/library/*` à faire)

### Tâches

- [x] Pages statiques : `/` (HomeView), `/contact`, `/team`, `/contribute`, `/donate`, `/pricing`. _(`app/(marketing)/...`)_ Placeholder `app/page.tsx` supprimé.
- [ ] `/library` + sous-routes `/library/*` (≈15 pages internes) — à migrer (arbre dédié).
- [x] Auth/accès : `/login`, `/logout`, `/register`, `/request-invite`, `/forgot-password`, `/forgot-password/[token]`, `/auth/callback` — toutes via `clientPage` sous le `Layout` marketing.
- [x] OIDC callback `app/(marketing)/auth/callback/page.tsx` (`'use client'`, `clientPage`). `redirect_uri`/`post_logout_redirect_uri` restent basés sur `window.location.origin` (`keycloakUserManager`) — flux complet à valider avec un Keycloak réel (hors sandbox).
- [x] **Redirect-after-login via `?from=`** : `RequireAuth` redirige vers `/login?from=<url encodé>` (au lieu de `<Navigate state>`), `loginForm` lit `?from=` via `useSearchParams` (remplace `location.state`, `LocationState`/helper supprimés).
- [x] Chaque vue importée directement par `page.tsx` (plus de lazy interne ; Next code-split par route).
- **Sortie** : routes servies en 200 ; flux login→callback→home complet à valider en local (Keycloak).

### Commits

| Hash       | Message                                                                             |
| ---------- | ----------------------------------------------------------------------------------- |
| `7547ddd6` | feat(next): home + auth routes (login/register/callback/…) + ?from= redirect (it.3) |

### Journal

- **`?from=`** : `RequireAuth` n'a plus de navigation state (inexistante sous Next). Il encode `pathname+search` dans `/login?from=`. `loginForm` décode `searchParams.get('from')` pour les 3 usages (redirect post-login + tracking `redirect_from` ×2). `LocationState` + `loginRedirectFrom(location.state)` supprimés.
- **Home** : `HomeView` gère son branchement auth (authed → dashboard ; non-auth → site marketing si `NEXT_PUBLIC_WEB_URL` défini, sinon contenu public). `NEXT_PUBLIC_WEB_URL` non défini ici → rend le contenu public (200).
- **Callback OIDC** : route créée et servie (200) ; le flux réel (échange de code, silent-renew iframe) dépend d'un Keycloak — à valider en local/staging.
- **Vérifié** : `next dev` → `/`, `/login`, `/register`, `/request-invite`, `/forgot-password`, `/forgot-password/abc123`, `/logout`, `/auth/callback` **tous HTTP 200**, zéro erreur compile/console. `tsc` clean non-incrémental **339 = baseline**. eslint `--max-warnings 0` + prettier OK.
- **Reporté** : `/library/*` (arbre de ~15 sous-pages) → prochaine passe It. 3.

---

## Itération 4 — Espace utilisateur & Pooling

**Statut** : ✅ terminé (18 routes servies en 200 sous `next dev`)

### Tâches

- [x] Groupe `app/(marketing)` → **`app/(main)`** (`git mv`) : un seul `Layout` pour tout l'app non-contextuel (marketing + accès + my + pooling).
- [x] Helper **`authedPage(loader, { permission?, grant? })`** dans `app/_lib/clientPage.tsx` = `clientPage` enrobé de `RequireAuth` (équivalent App Router des `<RequireAuth><Vue/></RequireAuth>` des configs react-router).
- [x] `/my/*` → `app/(main)/my/...` : `profile`, `preferences`, `lists`, `lists/[slug]` (`grantUserListEdit`), `alerts`, `materials`, `materials/add-from-templates`, `materials/[slug]/calendar`, `materials/[slug]/log-book`, `bookings/requests`, `bookings/as-owner`, `bookings/[id]`. + `/redirect` (public).
- [x] `/pooling*` → `app/(main)/pooling/...` : `pooling` (public), `pooling/new` (auth), `pooling/[slug]` (public), `pooling/[slug]/edit` + `pooling/[slug]/edit/[step]` (`grantPoolingMaterialEdit`).
- [x] Guards `RequireAuth grant=…` portés via `authedPage`.

### Commits

| Hash       | Message                                                     |
| ---------- | ----------------------------------------------------------- |
| `cb1a866c` | feat(next): /my/_ + /pooling/_ routes via authedPage (it.4) |

### Journal

- **`authedPage`** : factorise `RequireAuth` + `clientPage` ; les grants (`grantUserListEdit`, `grantPoolingMaterialEdit`) passés en option, `RequireAuth` lisant le param de route pour bâtir la ressource. Réduit chaque page authentifiée à un appel.
- **Groupe `(main)`** : renommage de `(marketing)` (les imports relatifs `../_lib/clientPage` restent valides, profondeur inchangée). Évite un 2e `Layout` (pas de remount header/footer entre zones).
- **Segments** : `/pooling/:slug/edit/:step` → `pooling/[slug]/edit/[step]` (segment simple, pas catch-all : un seul niveau `step`). Collisions statique/dynamique (`pooling/new` vs `pooling/[slug]`, `materials/add-from-templates` vs `materials/[slug]`) résolues nativement par Next (statique prioritaire).
- **Vérifié** : `next dev` → les 18 routes (`/pooling`, `/pooling/<slug>`, `/pooling/<slug>/edit[/<step>]`, `/my/profile|preferences|lists|lists/<slug>|alerts|materials|materials/add-from-templates|materials/<slug>/calendar|materials/<slug>/log-book|bookings/requests|bookings/as-owner|bookings/<id>`, `/redirect`) → **HTTP 200**, zéro erreur. `tsc` clean non-incrémental **= 339 (0 régression)** (penser à `rm -rf .next` avant `tsc` : les validateurs de routes générés par un `next dev` interrompu sont périmés). eslint `--max-warnings 0` + prettier OK.
- **Redirections RequireAuth** (non-auth → `/login?from=`) : côté client (après montage) → non observables via `curl` (200 = page compilée/servie) ; à valider en navigateur/local.

---

## Itération 5 — Circles & Networks

**Statut** : ✅ terminé (routes simples + espaces contextuels `c/[slug]`/`n/[slug]` servis en 200)

### Tâches

- [x] Routes publiques/simples : `/communities/discover`, `/communities/[slug]`, `/my/communities`, `/my/communities/new`, `/my/networks`, `/networks/new`, `/networks/[slug]` (boundary `networkShowViewClientLoader`).
- [x] **Layouts contextuels** `app/(main)/c/[slug]/layout.tsx` & `n/[slug]/layout.tsx` : guard It. 2 (`CommunityContextualGuard`/`NetworkContextualGuard`) + `ContextualUserSpaceLayout` (sidebar) dont le `<Outlet/>` est alimenté par `OutletProvider`, + `RouteLoaderDataProvider` exposant `{ kind, slug }`. Sous-routes complètes (dashboard, networks, materials[+add-from-templates / [materialSlug]/{edit[/step],calendar,log-book}], bookings/{as-owner,requests,[uuid]}, settings[/step], members[/[communitySlug]]).
- [x] **Shim loader-data** `src/routing/loaderData.tsx` (`useRouteLoaderData` + `RouteLoaderDataProvider`) — réimplémente `useRouteLoaderData` côté Next via contexte (consommé par `CommunityDashboardView`/`NetworkDashboardView`/`NetworkShowView`).
- [ ] Cohérence context-switch (`X-Communo-Context-Iri`, `localStorage contextIri`) avec navigations Next : la mécanique client (`Apollo middleware` + `Layout` dispatcher) est inchangée ; **à valider en navigateur** (dépend de l'auth/API).

### Commits

| Hash       | Message                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------- |
| `7381fe72` | feat(next): circles & networks routes + contextual c/n layouts + loader-data shim (it.5) |

### Journal

- **Espaces contextuels** : hiérarchie `app/(main)/layout.tsx` (Layout) → `c|n/[slug]/layout.tsx` (guard + `ContextualUserSpaceLayout`) → page. Double `OutletProvider` imbriqué : le `<Outlet/>` de `Layout` rend le layout contextuel (provider externe), celui de `ContextualUserSpaceLayout` rend la page (provider interne).
- **Loader-data** : les `clientLoader` exposaient des données via `useRouteLoaderData`. Shim par contexte (`src/routing/loaderData.tsx`) : les layouts contextuels fournissent `{ kind, slug }` ; la boundary `networks/[slug]` exécute `networkShowViewClientLoader` (grant + preview GraphQL) puis fournit `{ canManageNetworkCommunities, networkPreview }`. `index.next` exporte le shim ; `index.ts` ne réexporte que `RouteLoaderDataProvider` (Vite garde le vrai `useRouteLoaderData`).
- **Enfants contextuels** : auth gérée par le guard du layout → `clientPage` (pas `authedPage`). Params : `[slug]` (communauté/réseau) + `[materialSlug]` ; `members/[communitySlug]` optionnel rendu par 2 routes (`members` + `members/[communitySlug]`).
- **Vues Outlet** : variantes `*Page` (`CommunityDashboardPage`, `MyMaterialsPage`, `NetworkEditPage`…) ; `calendar`/`log-book` réutilisent les vues page (`MyBookingCalendarView`, `MaterialMaintenanceLogBookView`).
- **Vérifié** : `next dev` → échantillon des routes simples + `c/acme[/materials[/m1/edit]|/settings[/2]|/members|/bookings/b1|/networks|/materials/add-from-templates]` + `n/acme[/materials|/settings|/members[/sub1]]` + `networks/acme` → **HTTP 200**, zéro erreur. `tsc` clean non-incrémental **= 339 (0 régression)**. eslint `--max-warnings 0` + prettier OK.
- **Reporté** : flux context-switch complet (header `X-Communo-Context-Iri`) → navigateur/local ; `RouteErrorPage` (`useRouteError`) → `error.tsx` (It. 8).

---

## Itération 6 — Admin, Subscription, Social

**Statut** : ⬜ à faire

**Statut** : ✅ terminé

### Tâches

- [x] `/admin/*` sous `app/admin/layout.tsx` = `RequireAuth permission="ROLE_ADMIN"` + `AdminLayout` (hors `(main)`, sidebar propre, `<Outlet/>` via `OutletProvider`). 18 pages : index, users[/[slug]/edit], tech, networks[/[slug][/edit]], communities[/[slug][/edit]], materials[/[slug]/edit], categories, plans[/[id]/edit], subscriptions[/[id]], announcements.
- [x] `/subscribe/[slug]` (`SubscribeView`), `/user/[slug]` (`ProfileView`) sous `(main)`/`Layout`.
- [x] Grants admin (`grantAdmin{User,Community,Material,Plan}Edit`) via `authedPage` sur les 4 routes `…/edit` ; le reste en `clientPage` (auth couverte par le layout).
- [x] **404** : `app/not-found.tsx` (`NotFoundRoutePage`) — remplace `path: '*'`.

### Commits

| Hash        | Message                                                                             |
| ----------- | ----------------------------------------------------------------------------------- |
| _(à venir)_ | feat(next): admin + subscribe + user + 404 (it.6); posthog/web-vitals/sentry (it.7) |

### Journal

- **Admin hors `(main)`** : `AdminLayout` ≠ `Layout` marketing → `app/admin/` au niveau racine (hérite `app/layout.tsx` providers, pas le `Layout`).
- **Vérifié** : `next dev` → `/admin[/users[/u1/edit]|/tech|/networks[/n1]|/communities/c1/edit|/materials/m1/edit|/plans[/p1/edit]|/subscriptions/s1|/announcements]`, `/subscribe/plan1`, `/user/jane` → **200** ; `/nonexistent-xyz` → **404**. `tsc` clean **= 339**. eslint/prettier OK.

---

## Itération 7 — Services transverses

**Statut** : ✅ terminé (phase 1 ; `@sentry/nextjs` lourd reporté)

### Tâches

- [x] **Sentry** : `instrumentation-client.ts` (Next) — `Sentry.init` (@sentry/react) avec `browserTracingIntegration` + `replayIntegration`, `enabled: isProd`. Remplace l'init de `src/index.tsx`. `@sentry/nextjs` (sourcemaps/serveur, spans de navigation) reporté (post-prod).
- [x] **PostHog** : `app/_lib/PostHogPageview.tsx` (capture `$pageview` sur `usePathname`/`useSearchParams`), monté dans `providers`.
- [x] **Web Vitals** : `app/_lib/WebVitals.tsx` (`useReportWebVitals`), monté dans `providers`.
- [x] **Mercure SSE** : inchangé (client-only).
- [ ] **i18next** : reste client (refactor SSR → It. 9).
- _(`serviceWorker`/`wdyr`/overlay Vite supprimés avec le retrait Vite en It. 8.)_

### Commits

| Hash           | Message                       |
| -------------- | ----------------------------- |
| _(voir It. 6)_ | regroupé avec le commit It. 6 |

### Journal

- **Sentry sans react-router** : `reactRouterV7BrowserTracingIntegration` (qui prenait les hooks RR) remplacé par le `browserTracingIntegration` standard ; les spans de changement de route reviendront avec `@sentry/nextjs`.
- **`useSearchParams` dans `PostHogPageview`** : OK car les providers sont derrière la grille client-only (jamais rendus au SSR) → pas de souci de Suspense boundary en prod statique.

---

## Itération 8 — Bascule build / déploiement / E2E

**Statut** : ✅ `next build` (Turbopack) **passe en local** (1/1 static, `/_global-error` prérendu) ; `next dev` boote, home rendue sans erreur runtime (vérif navigateur headless). Reste : baseline perf, `sentry:sourcemaps`, déploiement.

### Tâches

- [x] **Retrait Vite (app)** : supprimés — `vite.config.mjs`, `index.html`, `src/index.tsx`, `src/wdyr.ts`, `src/serviceWorker.ts`, `src/reportWebVitals.ts`, `src/app/{createAppRouter,RootShell}.tsx` (→ `src/app/` n'existe plus), `src/routes/_hooks/useLazyComponents.tsx` + `useRouteConfig.tsx` + les 8 `use*RouteConfig.tsx`. (Vérifié : aucun import vivant hors chaîne Vite.)
- [x] **Error boundaries** : `app/error.tsx` (remplace `RouteErrorPage`/`errorElement`) + `app/global-error.tsx`. 404 = `app/not-found.tsx` (It. 6).
- [x] `package.json` : `dev`=`next dev --webpack`, `build`=`next build --webpack`, `start`=`next start` ; scripts Vite (`preview`, `build-with-sourcmap`, `start`/`build` Vite) retirés. **Vite/`@vitejs`/`vite-tsconfig-paths` conservés** (requis par Vitest + Storybook).
- [x] **Vitest** : config extraite de `vite.config.mjs` → `vitest.config.ts` (react-swc + tsconfig-paths ; `@/routing`→react-router sous Vitest).
- [x] `Dockerfile` : `CMD yarn dev` (dev) ; preview `yarn start` (après `yarn build`).
- [x] **Validation locale (yarn 4)** : `make yarn-install` ✅ ; `make test` ✅ **254 tests / 52 fichiers** (valide le dual-mode `@/routing`+`env` sous Vitest) ; `next build` **compile en 48s** ✅.
- [x] **Build gating** : `next build` lançait `tsc`+ESLint et échouait sur la **dette préexistante** (~339 erreurs `tsc` : framer-motion v6 `children`, Chakra v3 `spacing`/`sx`/`as`/`src`, fragments GraphQL, stories — **non liées à la migration**, déjà rouges avant). Vite `build` ne type-checkait pas → on reproduit : `typescript.ignoreBuildErrors` + `eslint.ignoreDuringBuilds` dans `next.config.ts` (tsc/lint restent des gates CI séparés via `make tsc`/`make lint-check`).
- [ ] **Restant (local)** : `rm -rf .next` avant `next build` (sinon types de routes périmés d'un ancien `(marketing)`) ; baseline perf LCP/bundle ; ajuster `sentry:sourcemaps` (`./build`→`.next`) ; **déploiement**. (Playwright déjà fragile avant migration — non bloquant, signalé par l'utilisateur.)
- [ ] `sentry:sourcemaps` : chemin `./build` (Vite) → `.next` à ajuster côté CI (local).

### Commits

| Hash       | Message                                                                              |
| ---------- | ------------------------------------------------------------------------------------ |
| `237c7b40` | refactor(next): remove Vite app chain + error boundaries + next build scripts (it.8) |

### Journal

- **Vite app retiré, Vite outillage conservé** : l'app ne build plus via Vite (Next only), mais Vitest **et** Storybook restent propulsés par Vite → `vite`, `@vitejs/plugin-react-swc`, `vite-tsconfig-paths` gardés ; `env.ts` garde sa branche Vite (utilisée par Vitest). `vite/client` reste dans `tsconfig.types`.
- **`error.tsx`** : `RouteErrorPage` dépendait de `useRouteError` (non porté Next) → nouvelle error boundary basée sur la prop `error`/`reset` de Next.
- **Vérifié** : `tsc` clean non-incrémental **= 338** (≤ baseline 339, aucun import cassé vers les fichiers supprimés) ; `next dev` (via `next --webpack`) boote, échantillon `/`, `/contact`, `/login`, `/my/profile`, `/c/acme`, `/admin`, `/pooling/x` → **200**, zéro erreur. `yarn dev`/`make` non exécutables ici (corepack yarn 4 bloqué) → **valider en local**.

### Journal — session debug build/run local (2026-06-16)

Le code It.8 avait été livré mais jamais buildé/lancé jusqu'au bout en local. Quatre bugs trouvés et corrigés :

1. **`NODE_ENV` codé en dur (cause racine).** `docker-compose.yml` posait `NODE_ENV=development` sur le service `node`, ce qui contaminait `next build` (les `make yarn`/`make up` réutilisent ce service). React chargeait alors son build _development_ dans le worker d'export _production_ → dispatcher `null` → `Cannot read properties of null (reading useState/useContext)` au prerender de `/auth/callback` puis `/_global-error`. **Fix** : retrait de la ligne `NODE_ENV=development` — Next pose lui-même `development` (dev) / `production` (build). C'était aussi la source du warning « non-standard NODE_ENV ». Symptôme initial signalé : `ENOENT .next/prerender-manifest.json` = un `next start` lancé sur un build avorté.
2. **Retour à Turbopack (demande utilisateur).** Webpack n'était imposé que par (a) la résolution `@/routing` et (b) le traitement SVG. Build Turbopack confirmé OK (le bug `/_global-error` venait de NODE_ENV, pas du builder). **Fix** : `next.config.ts` repassé en `turbopack.resolveAlias` pour `@/routing` (l'alias l'emporte sur le tsconfig-path `@/*`) ; scripts `dev`/`build` sans `--webpack`.
3. **`@/routing` résolvait vers la version react-router sous Next** → `useNavigate() may be used only in the context of a <Router>` au mount client (jamais vu car seul `curl` — sans JS — avait été testé ; le shell SSR est `null` via le gate `mounted`). **Fix** : `turbopack.resolveAlias['@/routing'] = './src/routing/index.next.tsx'`. Vérifié via navigateur headless : home rendue, 0 erreur.
4. **SVG → plus besoin de config bundler.** Unique `import x from './x.svg'` (`CommunityIcon.tsx`) déplacé en `public/illustrations/community.svg` (référencé par URL, comme les ~38 autres SVG). Supprime le besoin du rule webpack `asset/resource`.

Annexe : clé `eslint` retirée de `next.config.ts` (non reconnue par Next 16, `next lint` supprimé). `app/error.tsx`/`not-found.tsx`/`global-error.tsx` inchangés (pistes Chakra explorées puis annulées — le coupable était NODE_ENV).

5. **Storybook cassé après le retrait de `vite.config.mjs`.** `@storybook/react-vite` héritait automatiquement des alias (`@`, `@components`, `@utils`) + `vite-tsconfig-paths` depuis `vite.config.mjs` (supprimé It. 8) ; sans lui, les stories ne résolvaient plus les imports `@/…`. **Fix** : `viteFinal` dans `.storybook/main.ts` qui rajoute `tsconfigPaths()` + les 3 alias (réplique l'ancien `vite.config.mjs`). `@/routing` → `index.ts` (react-router) comme sous Vitest ; le Router context vient de `storybook-addon-remix-react-router`. Vérifié : `build-storybook` ✅ en 23s. `storybook-static/` ajouté au `.gitignore`.

### Commits — session debug build/run

| Hash       | Message                                                                  |
| ---------- | ------------------------------------------------------------------------ |
| `3f59b12f` | fix(next): unpin NODE_ENV in compose so next build uses production React |
| `64cc0ee8` | refactor(next): build and run on Turbopack instead of webpack            |
| `c97f4912` | refactor(next): serve CommunityIcon SVG from public/ as a URL            |
| `dc2c97d1` | fix(storybook): restore vite path aliases via viteFinal                  |
| `55db8f93` | chore(storybook): upgrade to v10 and migrate to framework-based imports  |

---

## Itération 9 — SEO + Adoption SSR/RSC progressive (post-prod)

**Statut** : 🟡 SEO de base livré ; SSR/RSC profond = itératif post-déploiement

### Tâches

- [x] **Metadata SEO** : `app/layout.tsx` enrichi (`metadataBase`, `title.template`, `description`, `openGraph`, `twitter`) + `app/_lib/site.ts` (`SITE_URL`, override `NEXT_PUBLIC_SITE_URL`). Vérifié : `<title>`, `og:*`, `twitter:*` rendus dans le `<head>`.
- [x] **`app/robots.ts`** (remplace `public/robots.txt`, supprimé pour éviter le conflit ; disallow `/admin`,`/my`,`/c/`,`/n/`,`/auth/`,`/logout`,`/redirect`) + **`app/sitemap.ts`** (routes publiques statiques). Vérifié : `/robots.txt` + `/sitemap.xml` servis.
- [ ] **`generateMetadata` dynamique** (titres/OG data-driven : `/communities/[slug]`, `/user/[slug]`, `/networks/[slug]`) — nécessite un fetch serveur.
- [ ] **Retirer `ssr:false` page par page** sur les routes publiques indexables → vrai SSR. Implique de lever la grille client-only (Chakra SSR/registry emotion, i18n SSR, neutraliser `window`/`localStorage`) → **gros refactor, itératif post-prod**.
- [ ] **Apollo SSR** via `@apollo/client-integration-nextjs` (RSC + streaming) pour le fetch serveur. Refactor i18n SSR si nécessaire. `@sentry/nextjs` (sourcemaps/serveur).

### Commits

### Tâches (suite — prototype SSR/RSC)

- [x] **Prototype RSC `generateMetadata` data-driven** sur `/communities/[slug]` et `/user/[slug]` : pages converties en **Server Components** ; `generateMetadata` fait un **fetch GraphQL côté serveur** (`app/_lib/serverGraphql.ts`, `fetch` minimal + ISR `revalidate`, fallback si API injoignable) → `<title>`/description/`openGraph` **par entité** (+ `robots noindex` si `circle.indexable=false`). Le corps interactif reste un îlot client (`*ShowClient` via `clientPage`).

### Commits

| Hash        | Message                                                                             |
| ----------- | ----------------------------------------------------------------------------------- |
| _(à venir)_ | feat(next): SEO metadata + robots + sitemap (it.9 base)                             |
| `0bff4f38`  | feat(next): SSR/RSC prototype — generateMetadata server fetch (/communities, /user) |

### Journal

- **SEO sans démonter l'archi client-only** : metadata/robots/sitemap sont rendus **côté serveur** (exports de Server Components / route handlers) et fonctionnent même si le `<body>` reste client-only (grille de providers). → valeur SEO immédiate sans toucher au lift-and-shift.
- **Prototype SSR/RSC** : `generateMetadata` (async Server Component) tourne **côté serveur indépendamment de la grille client-only** → on récupère un vrai gain SEO (titres/OG par communauté/profil) **sans** lever la grille. La query `circle(id:"/circles/<slug>")` / `user(id:"/users/<slug>")` est volontairement minimale (pas d'Apollo, lecture publique). Vérifié : routes 200 ; API éteinte en sandbox → fallback propre vers les metadata par défaut (les titres par entité apparaissent dès que l'API répond, à valider en local).
- **Reste pour le SSR du _corps_** : rendre le HTML de la vue côté serveur (crawlable) nécessite de **lever la grille client-only** (déplacer `<Providers>` du root layout vers les groupes, Chakra SSR/registry emotion, i18n SSR, neutraliser `window`) → vrai chantier phase-2, page par page, à partir de ce patron.
- **`metadata` interdit en `'use client'`** : les pages `clientPage` ne peuvent pas exporter `metadata` → patron _Server page (`page.tsx`) + îlot client (`*ShowClient.tsx`)_.
- **Conflit `public/robots.txt`** : Next refuse un fichier public **et** une route `app/robots.ts` pour le même chemin → `public/robots.txt` supprimé au profit de la version dynamique (qui pointe le sitemap via `SITE_URL`).

---

## Itération 10 — Nettoyage post-migration

**Statut** : 🟡 dépendances mortes retirées ; reste la dette `tsc` + chantiers itératifs

### Fait

- **Dépendances retirées** (vérifiées sans usage source) : `history` (react-router v7 embarque la sienne), `rollup-plugin-visualizer` (plugin de l'ancien `vite.config`), `@welldone-software/why-did-you-render` (wdyr supprimé en It. 8).
- **Trim `WHY_DID_YOU_RENDER`** de `src/config/env.ts` (interface + 2 builders) et `src/vite-env.d.ts`.
- ⚠️ **À faire en local** : `yarn install` pour **purger le `yarn.lock`** des paquets retirés (la sandbox ne peut pas lancer yarn 4).

### Conservé volontairement (NE PAS supprimer)

- **`vite`, `@vitejs/plugin-react-swc`, `vite-tsconfig-paths`** : requis par **Vitest** (`vitest.config.ts`) ; **`@vitejs/plugin-react` + `@storybook/*-vite`** par **Storybook v10**. Vite n'est plus le builder d'app mais reste l'outillage test/stories.
- **`react-router`** : encore résolu par `@/routing` (`index.ts`) sous **Vitest/tsc/Storybook**. Le retirer suppose de migrer Vitest hors react-router (ex. `next-router-mock`) → chantier dédié.
- **`src/setupTests.ts`** : non importé par nom mais **ancre les globals Vitest (`describe`/`it`/`expect`) pour `tsc`** (le `types` de tsconfig est restrictif). Le retirer ré-ajoute ~375 erreurs `tsc` dans les tests.
- `vite/client` dans `tsconfig.types` + branche Vite de `env.ts` : utilisés par Vitest.

### Reste (itératif)

- **Dette `tsc` préexistante : 338 → 279** (−59), correctifs racine, comportement préservé (254 tests Vitest verts) :
  - **framer-motion v6 → v12.40** (React-19 natif) : codemod `motion(X)`→`motion.create(X)` (12 fichiers) + `AnimatePresence exitBeforeEnter`→`mode="wait"` + `motion<Props>(Button)`→`motion.create` ; shim de types supprimé (v12 type `children` nativement). Résout aussi les `motion(Component)` custom. Reste 1 cas (`WantedOtherCTAItem` : collision prop `transition` Chakra vs framer — intention auteur requise). ⚠️ **QA visuelle des animations** recommandée (les tests ne valident pas le rendu animé).
  - **Chakra v3 `spacing`→`gap`** (Stack, 2 fichiers) → corrige aussi un vrai bug v3 (`spacing` ignoré).
  - **Chakra v3 `sx`→`css`** (`MessageAvatar`, 1 occurrence — c'était le seul `sx=` du repo).
  - **`@types/mapbox-gl` ^3 → ^2.7.21** (aligné sur `mapbox-gl` v2, sans types embarqués).
  - **Restant ~279, owners + vérif runtime requis** (pas en aveugle) : fragments/typages GraphQL (`TS2345`/`TS2741` — via codegen/fragments), null-safety (`TS18048`/`TS18047`), props polymorphes Chakra v3 restantes (`as`/`src`/`viewBox`, compound `Field`/`NativeSelect` → recipes), imports cassés (`AdminCommunitiesListMode`, `CircleOption`, `MockedProvider` apollo v4), stories (~30, non livrées).
- **`/library/*`** (~15 pages design-system) non migrées.
- **SSR/RSC du corps** (lever la grille client-only : `<Providers>` par groupe, Chakra SSR, i18n SSR), **Apollo SSR**, `generateMetadata` dynamique étendu.
- 2 `process.env.NODE_ENV` parasites dans `importManager.ts`.
- Cruft préexistant hors scope : dép `eslint-plugin@^1.0.1` (douteuse, antérieure à la migration).

### Librairies écosystème Next — intégrées

- **`next/font`** (Bricolage Grotesque auto-hébergée, variable `--font-bricolage` consommée par le token `heading`) → suppression du `@import` Google Fonts + des `preconnect`. League Gothic (inutilisée) retirée. ⚠️ **vérif visuelle** du rendu à faire.
- **`nuqs`** (`NuqsAdapter` dans `app/providers.tsx`) — état d'URL type-safe ; à brancher sur les filtres/pagination (les 7 sites `setSearchParams`).
- **`@sentry/nextjs`** — remplace `@sentry/react` : `instrumentation-client.ts` (+ `onRouterTransitionStart` pour les spans de navigation), `instrumentation.ts` (`register` + `onRequestError`), `sentry.server.config.ts` / `sentry.edge.config.ts`, `withSentryConfig` dans `next.config.ts` (upload sourcemaps au build → **remplace le script `sentry:sourcemaps`** ; nécessite `SENTRY_AUTH_TOKEN`). _Note : warning bénin « Failed to patch lockfile » en sandbox (npm/yarn) — propre sous yarn._
- **`@next/bundle-analyzer`** (`next.config.ts`, gardé par `ANALYZE=true`) + script **`analyze`** — remplace `rollup-plugin-visualizer`.
- **`@next/eslint-plugin-next`** (`eslint.config.mjs`, scope `app/`+`src/`, `no-img-element` off) — règles App Router. `eslint app` = 0 violation.
- **`@next/third-parties`** — installé (chargement optimisé des scripts tiers : Google Maps embed, GTM, Crisp/Chatwoot) ; à utiliser au besoin.

⚠️ **Lockfile** : `package.json` mis à jour ; lancer **`yarn install`** en local pour synchroniser `yarn.lock` (sandbox = npm, ne peut pas écrire le lockfile yarn 4).

### Librairies envisagées (non installées)

- **`@apollo/client-integration-nextjs`** (Apollo SSR/RSC), **i18n SSR** (`next-intl` ou `next-i18n-router`), **`@t3-oss/env-nextjs`+`zod`** (env validé, remplacerait `env.ts`), **`next/og`** (images OG dynamiques), **`sharp`+`next/image`** (si migration des `<img>`).
