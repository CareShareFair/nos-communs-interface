FROM node:26.13.1

WORKDIR /usr/src/app

ENV NODE_ENV=development COREPACK_ENABLE_DOWNLOAD_PROMPT=0

# Enable Corepack to ensure consistent package manager usage
# Node 25+ no longer bundles corepack.
RUN npm install -g corepack@0.36.0 && corepack enable

RUN apt-get update && apt-get install -y xdg-utils

ARG UID=1000
RUN userdel node && useradd --uid $UID --create-home user
USER user

EXPOSE 6006
