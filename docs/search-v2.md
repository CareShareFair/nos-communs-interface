# New material search (`/pooling`, Epic COM-252)

The redesigned search behind the PostHog flag `new-search`, and what it takes to roll it out
and to retire the old one. Product decisions and the full story list live in
`design/recherche/plan-us.md` (monorepo root).

- **Who sees it**: signed-in members of at least one active community, when `new-search` is on
  for them. Anonymous visitors, members without a community and pending members keep the
  current screens (`PoolingSearchRoute.tsx`), whatever the flag.
- **Code**: `src/components/views/pooling/Search/v2/` (`SearchPage.tsx` is the entry point),
  the connected home in `src/components/views/HomeView/SearchHome/`, the nav field in
  `src/components/molecules/Menu/SearchBar.tsx`.
- **"For whom"** is the app's global context, picked in the header menu (COM-269): the Apollo
  middleware sends it as `X-Communo-Context-Iri`; nothing on the page overrides it.

## URL parameters

The URL is the whole search: every criterion is read from it and written to it
(`searchParams.ts`, nuqs). A shared or saved link reopens the same search. Defaults are left
out of the URL.

| Param                        | Value                                                         | Meaning                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`                          | text                                                          | Free-text query.                                                                                                                                            |
| `in`                         | `c:<circle slug>` / `n:<network slug>`, repeatable            | "Where": communities or networks searched. Absent = all my access. Entries the API cannot apply are removed with a toast.                                   |
| `cat`                        | category slug, repeatable                                     | Categories (a parent covers its children).                                                                                                                  |
| `from`, `to`                 | `YYYY-MM-DD`                                                  | Dates. **An indication only**: unavailable materials stay listed, with a coverage pill.                                                                     |
| `qty`                        | integer ≥ 1 (max 9999)                                        | Quantity needed: coverage pills and the stock need banner (combination of lenders).                                                                         |
| `radius`                     | km, 1–100                                                     | Radius around the origin.                                                                                                                                   |
| `around`                     | `me`, `c:<slug>`, `<lat>,<lng>`, `map`                        | Origin of distances. Absent = the API's default centre (seat of the circle in context, else my position). `map` = the map area (`bbox`) bounds the results. |
| `bbox`                       | `west,south,east,north` (4 decimals)                          | Map area, with `around=map`.                                                                                                                                |
| `free`                       | `1`                                                           | Free in context only.                                                                                                                                       |
| `budget`                     | integer ≥ 0 (€ / day)                                         | Daily budget max.                                                                                                                                           |
| `mine`                       | `1`                                                           | Include my own materials (hidden by default).                                                                                                               |
| `comanaged`                  | `1`                                                           | Only what I co-manage.                                                                                                                                      |
| `nodeposit`, `photos`, `new` | `1`                                                           | Without deposit, with photos, added this month.                                                                                                             |
| `sort`                       | `relevance` (default), `price`, `newest`, `stock`, `distance` | Order.                                                                                                                                                      |
| `view`                       | `grid` (default), `map`                                       | Layout. Legacy `list` / `mixed` are rewritten to `grid` / `map`.                                                                                            |
| `page`                       | integer (1 is left out)                                       | Results page (24 per page).                                                                                                                                 |
| `preview`                    | material slug                                                 | Quick preview open on that material.                                                                                                                        |
| `highlight`                  | material slug                                                 | Result put forward (saved-search notification links).                                                                                                       |
| `for`                        | —                                                             | Legacy (before COM-269): read and dropped in place, never applied.                                                                                          |

**Material page pre-filled from the search** (US-24): `/pooling/<slug>?book=1&start=YYYY-MM-DD&end=YYYY-MM-DD&qty=N&for=<me|circle slug>`
opens the period step with the search's dates and quantity; `book=1` is consumed once open.

## PostHog events

Defined in `v2/tracking.ts`. No identifier is ever sent (no user, circle or network id); only
the typed query is forwarded, as the old search did.

Every search event carries the search summary: `search_version: "v2"`, `new_search_flag`,
`search_terms`, `has_query`, `filters` / `filter_count`, `category_count`,
`where_circle_count`, `where_network_count`, `view`, `sort`, `page`.

| Event                       | When                                                              | Extra properties                                                                   |
| --------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `search_performed`          | A query or a filter is applied (not the bare `/pooling` listing). | —                                                                                  |
| `search_results_loaded`     | Every response, bare listing included.                            | `results_count`, `total_count`, `duration_ms`, `has_alert`                         |
| `search_error`              | Every failed response.                                            | `error_message`                                                                    |
| `search_filter_applied`     | A filter is added, removed or changed.                            | `filter`, `action`, `filter_count`                                                 |
| `search_view_changed`       | Grid ⇄ map.                                                       | `from`, `to`                                                                       |
| `search_map_area_searched`  | "Rechercher dans cette zone".                                     | `results_count`                                                                    |
| `search_preview_opened`     | Quick preview opened.                                             | `position`, `source` (`card`, `map`, `url`)                                        |
| `search_suggestion_picked`  | A suggestion of the nav field is picked.                          | `kind`, `position`, `query_length`                                                 |
| `search_saved`              | A search is saved.                                                | `alert_enabled`, `filter_count`, `source` (`toolbar`, `empty_state`, `stock_need`) |
| `search_shared`             | The share link is copied.                                         | `filter_count`                                                                     |
| `search_combination_viewed` | The combination dialog of the stock need is opened.               | `lender_count`, `fully_covered`                                                    |
| `search_batch_booked`       | "Réserver les N en une fois" is sent.                             | `line_count`, `success_count`, `failure_count`                                     |

The old search sends `search_performed`, `search_results_loaded` and `search_error` too, with
the same legacy properties but **without** `search_version`: break old-versus-new insights
down by `search_version`, and by `has_query` (the old search only reported typed queries).

## Feature flag and rollout

- Flag key: `new-search` (`src/hooks/featureFlags/useNewSearchFeature.ts`), default **off**.
  The code never changes it: its rollout is set in PostHog. While PostHog answers (1.5 s at
  most, once per page load) members see a neutral loader rather than the old page.
- To force it on in a browser, use the PostHog toolbar's flag overrides. The e2e suite forces
  it per page by patching PostHog's answer (`e2e/support/featureFlags.ts`).

**Tiers**: 10 % → 50 % → 100 % of signed-in members, at least a few days each, raising only
when the previous tier is healthy:

| Watch (on `search_version = v2`)                                        | Healthy | Roll back when           |
| ----------------------------------------------------------------------- | ------- | ------------------------ |
| Error rate: `search_error` / (`search_results_loaded` + `search_error`) | ≤ 2 %   | **> 2 %** over a day     |
| `search_results_loaded.duration_ms`, p95                                | ≤ 3 s   | **p95 > 3 s** over a day |

Compare with the old search over the same period (no `search_version`). Before each tier, run
the smoke test from the monorepo root (`make e2e-smoke`) and the search suite below.

**Rolling back** is setting the flag back to the previous tier (or 0 %) in PostHog: no deploy,
members get the old page on their next load. Saved searches and their alerts keep working
(back end); their links open `/pooling`, where the old page applies the query only.

## Back end: index and reindex

Materials are served by a versioned OpenSearch index behind the `materials` alias: a full
reindex builds a new `materials_v*` index and swaps the alias, without downtime. Run from
`back/`:

| Command                                                               | What it does                                                                                                       |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `make search-status`                                                  | Connection, which physical index (and mapping version) the alias serves, document count, stale-mapping warning.    |
| `make search-reindex`                                                 | Queues a full reindex of materials, categories and circles (needs the Messenger worker: `make messenger-consume`). |
| `make search-reindex-sync`                                            | Reindexes materials in the same process (debug).                                                                   |
| `make search-reindex-reset`                                           | Unblocks, deletes and rebuilds every index (dev only, destructive).                                                |
| `docker compose exec php bin/console app:search:test-query "chaises"` | Runs the API's search for a term, to check relevance.                                                              |

After a deploy that changes the mapping, check `make search-status` shows the new version
before raising a tier. A count of zero with documents in the index usually means a stale
mapping: rebuild the index, a reindex into it is not enough.

## Tests

- Unit: `make test c="--run src/components/views/pooling/Search/v2 src/components/views/HomeView"`.
- End to end (Playwright, host): `e2e/specs/search-v2.spec.ts` is the whole journey with the
  page object `e2e/pages/SearchPage.ts` — search, category, context switch, map, preview,
  pre-filled booking and back, shared link, empty search saved with its alert — and audits each
  screen with axe-core (`e2e/support/axe.ts`: WCAG A/AA, no critical or serious violation).
  `home-v2.spec.ts` covers and audits the home; `search-map`, `search-preview`,
  `search-availability`, `search-booking-deep-link` and `search-batch-booking` the details.

  ```bash
  E2E_SKIP_RELOAD=1 E2E_NO_WEBSERVER=1 make -B e2e PW_ARGS='search-v2.spec.ts home-v2.spec.ts --project=chromium'
  ```

  Without `E2E_SKIP_RELOAD=1` the run reloads the fixtures (it empties the dev database). The
  journey sets the app context back to the user's own and deletes the search it saved.
  Keycloak only accepts the `http://localhost:3000` origin: if that port is taken, serve the
  front on another one and map it in Chrome (`--host-resolver-rules="MAP localhost:3000 127.0.0.1:<port>"`).

## Acceptance checklist

**Camille** (admin of an association, member of a neighbourhood community):

- [ ] Home: "Que cherchez-vous ?", for whom and where, popular categories, my communities,
      new materials, my bookings still there.
- [ ] A category from the home opens `/pooling?cat=`; switching the context in the menu keeps
      the URL and changes prices and results, without a full reload.
- [ ] "Where", chips, removing a chip, "Tout effacer"; the URL copied into another window
      reopens the same search (same chips).
- [ ] Map view: pins per unit, row ⇄ pin hover, "Rechercher dans cette zone", "Zone de la
      carte" chip; the seats of my communities.
- [ ] "40 chaises du 14 au 15 juin": coverage pills, yellow banner, combination dialog,
      "Réserver les N en une fois" in the association's name with a report per line; one line
      failing (insurance) does not stop the others.
- [ ] Preview, "Réserver pour …" opens the material page on its period step, pre-filled;
      "Retour" comes back to the search with the preview open.
- [ ] Empty results: "Créer une alerte" with the criteria; "Mes recherches" lists it.

**Thomas** (owner, co-manager of a trailer, member of a community in an isolated white-label
network):

- [ ] On the network's domain, "where" is locked to the network; no suggestion from outside.
- [ ] My materials are hidden by default; "Avec les miens" shows them with "À vous", the
      trailer with "Co-géré".
- [ ] "Gratuit", sort by price, preview; "chaises" finds "Chaise pliante".
- [ ] Save "barnum" with its alert; another account publishes a barnum → in-app and e-mail
      notification whose link opens the search with the material highlighted.

**Everyone**: keyboard only (Tab through facets, rows, pins, preview, dialogs; Escape closes
and gives the focus back), a screen reader on the results line and the stock need banner
(`aria-live`), and an anonymous visitor on `/pooling?q=barnum` still gets the old anonymous
page.

## Retiring the old search (two weeks after 100 %)

Once the flag has been at 100 % for two weeks with healthy metrics:

1. `PoolingSearchRoute.tsx`: render `SearchPage` for members, and the edge screens
   (`edge/UnauthenticatedSearchView`, `edge/NoCommunitySearchView`, the pending requests) for
   the others, without the flag or its loader.
2. Delete `SearchView.tsx`, `__tests__/SearchView.test.tsx` and `searchMaterial.graphql` if
   nothing else uses its operation, then `make graphql_codegen`.
3. Delete the flag: `src/hooks/featureFlags/useNewSearchFeature.ts` and its exports in
   `hooks/featureFlags/index.ts`; drop its other readers (`AuthenticatedHomeContent.tsx`,
   `Menu/search/useNavSuggestions.ts`, `my/alerts/savedSearchesWording.ts`,
   `Dashboard/SearchTrends/useSearchTrendsLinkable.ts`), the `new_search_flag` property of
   `tracking.ts`, and the `enableFeatureFlags(…, ['new-search'])` calls of the e2e specs.
   Then delete the flag in PostHog.
4. `CreateAlertEmptySearch` (`molecules/Material/MaterialList/`) is still rendered by
   `PaginatedMaterialList` for the community page and the profile: delete it only with that use.
5. If Apollo `typePolicies` (`src/apollo/main/client.ts`) changed since the flag was created
   (`git log main.. -- src/apollo`), increment `SCHEMA_VERSION` in
   `src/apollo/main/cachePersist.ts` so persisted caches of the old shape are dropped.
   None had changed when this was written.
