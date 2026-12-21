FROM node:26.13.1 AS dev

WORKDIR /usr/src/app

COPY package.json pnpm-lock.yaml ./

# Node 25+ no longer bundles corepack. COREPACK_HOME is shared so the non-root
# user reuses the pnpm release fetched here instead of downloading it again.
ENV COREPACK_HOME=/opt/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@0.36.0 && corepack enable && corepack install && chmod -R a+rX $COREPACK_HOME
RUN pnpm install --frozen-lockfile

ARG UID=1000
RUN userdel node && useradd --uid $UID --create-home user
USER user
# Created as `user` so the pnpm-store volume mounted here is writable.
RUN mkdir -p /home/user/.local/share/pnpm/store

EXPOSE 3000

# Next.js dev server (was Vite). Production deploy: `pnpm build` then `pnpm start`.
CMD ["pnpm", "dev"]

FROM dev AS preview
ENV NODE_ENV=production
EXPOSE 3000

# Requires a prior `pnpm build` (next build) in the deploy pipeline.
CMD ["pnpm", "start"]
