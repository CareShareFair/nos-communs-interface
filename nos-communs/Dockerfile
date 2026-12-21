# =============================================================================
# Construction de l'interface Communo (Next.js) pour le VPS.
#
# Pourquoi ce fichier existe : le Dockerfile du dépôt communo-front ne copie pas le
# code et suppose une compilation faite ailleurs. On le remplace ici, SANS modifier
# le dépôt de Communo (Compose l'utilise avec le dossier communo-front comme contexte).
#
# Les adresses publiques (NEXT_PUBLIC_*) sont figées au moment de la compilation :
# elles arrivent en arguments depuis compose.vps.yml. Aucune n'est secrète.
# =============================================================================

# Même version de Node que Communo
FROM node:26.13.1 AS construction

WORKDIR /app

# pnpm via corepack (Node 25+ ne l'embarque plus)
ENV COREPACK_HOME=/opt/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@0.36.0 && corepack enable

# Dépendances d'abord (mises en cache entre deux constructions)
COPY package.json pnpm-lock.yaml ./
RUN corepack install && pnpm install --frozen-lockfile

# Code source
COPY . .

# On retire les fichiers .env de Communo : ils contiennent des adresses de
# développement (localhost) qui seraient sinon intégrées à l'interface.
RUN rm -f .env .env.local .env.production .env.production.local

# Nom du site : « Nos Communs » à la place de « Communo » (textes, onglet, logo,
# carton par défaut, étiquettes). Le script et les images sont dans marque/ de ce
# dépôt (contexte « marque » déclaré dans compose.vps.yml). La construction
# s'arrête si un « Communo » visible reste, par exemple après une mise à jour.
COPY --from=marque . /tmp/marque
RUN node /tmp/marque/front/appliquer-marque.mjs /app /tmp/marque && rm -rf /tmp/marque

# Valeurs publiques de production, reçues de compose.vps.yml
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_WEB_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_KEYCLOAK_URL
ARG NEXT_PUBLIC_KEYCLOAK_REALM
ARG NEXT_PUBLIC_KEYCLOAK_CLIENT_ID
ARG NEXT_PUBLIC_KEYCLOAK_TOKEN_EXCHANGE_CLIENT_ID
ARG NEXT_PUBLIC_KEYCLOAK_GOOGLE_IDP_ALIAS
ARG NEXT_PUBLIC_KEYCLOAK_MICROSOFT_IDP_ALIAS
ARG NEXT_PUBLIC_MERCURE_PUBLIC_URL
ARG NEXT_PUBLIC_COOKIE_DOMAIN
ARG NEXT_PUBLIC_CONTACT_EMAIL
ARG NEXT_PUBLIC_MAP_PROVIDER
ARG NEXT_PUBLIC_MAP_LIGHT_URL
ARG NEXT_PUBLIC_MAP_DARK_URL
ARG NEXT_PUBLIC_GEOCODER
ARG NEXT_PUBLIC_PHOTON_URL
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
ARG NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
ARG NEXT_PUBLIC_CMS_URL
ARG NEXT_PUBLIC_CMS_ACCESS_TOKEN
ARG NEXT_PUBLIC_CRISP_WEBSITE_ID
ARG NEXT_PUBLIC_CHATWOOT_BASE_URL
ARG NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_PUBLIC_POSTHOG_KEY
ARG NEXT_PUBLIC_PUBLIC_POSTHOG_HOST
ARG NEXT_PUBLIC_AUTH_OIDC_DEBUG
ARG NEXT_PUBLIC_GITLAB_LINK
ARG NEXT_PUBLIC_DISCORD_INVITATION_LINK
ARG NEXT_PUBLIC_MASTODON_LINK
ARG NEXT_PUBLIC_LINKEDIN_LINK
ARG NEXT_PUBLIC_FACEBOOK_LINK

# Pas d'envoi de statistiques ni de cartes de source vers des services tiers
ENV NEXT_TELEMETRY_DISABLED=1 \
    SENTRY_AUTH_TOKEN= \
    POSTHOG_PERSONAL_API_KEY= \
    POSTHOG_PROJECT_ID= \
    CDN_URL=

# Compilation (pic de mémoire de 2 à 4 Go : swap actif ou autres services arrêtés)
RUN NODE_OPTIONS=--max-old-space-size=3072 pnpm build

# Allègement (13 déc. 2026 : l'image pesait 7 Go, voir docs/espace-disque.md).
# On retire ce qui ne sert qu'à compiler : le cache de compilation (.next/cache) et les
# outils de développement (devDependencies). Les modules utiles au démarrage (next,
# @sentry/nextjs et @posthog/nextjs-config importés par next.config.ts, typescript pour
# lire ce fichier .ts) sont des dépendances normales : ils restent. À revérifier après
# une mise à jour de Communo. CI=true évite une question interactive de pnpm.
RUN rm -rf .next/cache \
 && CI=true pnpm prune --prod \
 && rm -rf /root/.cache /root/.local/share/pnpm


# --- Image finale : seulement de quoi lancer « next start » ---
FROM node:26.13.1-slim AS execution

WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000

# Utilisateur sans privilèges, créé AVANT la copie : la copie lui donne directement
# les fichiers (--chown). Avant, un « chown -R » après la copie dupliquait toute
# l'application dans une seconde couche de l'image (plusieurs Go en double).
# Pas de copie de corepack/pnpm : le démarrage appelle node directement.
RUN useradd --create-home --uid 10001 communo
COPY --from=construction --chown=communo:communo /app /app
USER communo

EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000", "-H", "0.0.0.0"]
