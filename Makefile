include .env .env.local
DOCKER_COMPOSE_FILE =
DOCKER_COMP = docker compose $(DOCKER_COMPOSE_FILE)
DOCKER_RUN = $(DOCKER_COMP) run --rm --no-deps node
DOCKER_OPTS =

CROWDIN_CONT = $(DOCKER_COMP) run --rm crowdin
CROWDIN = $(CROWDIN_CONT) crowdin
PNPM = $(DOCKER_COMP) run --rm --no-deps node pnpm
NPX = $(DOCKER_COMP) run --rm --no-deps ${DOCKER_OPTS} node npx

.PHONY = codegen test lint-check lint-a11y analyze analyze-stop clean-next

up: stop
	@$(DOCKER_COMP) up --detach --remove-orphans ${DOCKER_OPTS}
restart:
	@$(DOCKER_COMP) restart ${DOCKER_OPTS}
stop:
	@$(DOCKER_COMP) stop ${DOCKER_OPTS}
ps:
	@$(DOCKER_COMP) ps -a
logs:
	@$(DOCKER_COMP) logs -n 100
logs_watch:
	@$(DOCKER_COMP) logs -f -n 100
# Purge the Next.js/Turbopack build cache (.next). The Turbopack persistent dev
# cache (.next/dev/cache, an LSM store) can grow to tens of GB if the dev server
# restart-loops and never compacts — filling the disk and triggering
# `No space left on device` write failures. Run this to reclaim it.
clean-next:
	@$(DOCKER_COMP) stop node || true
	@du -sh .next 2>/dev/null || true
	@rm -rf .next && echo ".next purged"
	@$(DOCKER_COMP) up --detach node
npx:
	@$(NPX) $(c)
BUILD_OPT=--pull
docker_build:
	$(DOCKER_COMP) build ${BUILD_OPT}

pnpm:
	@$(PNPM) $(c)
test:
	@$(PNPM) test $(c)
run:
	@$(DOCKER_RUN) $(c)
pnpm-build:
	@$(PNPM) build
lint:
	@$(PNPM) format
	@$(PNPM) lint --fix
lint-check:
	@$(PNPM) lint:check
# Non-gating accessibility lint pass (jsx-a11y recommended). Advisory only —
# not wired into lint-check. Use it to measure/burn down a11y debt.
lint-a11y:
	@$(PNPM) lint:a11y
tsc:
	@$(PNPM) exec tsc --noEmit

# Bundle analyzer (Turbopack). Needs a prior `make pnpm-build`. Runs with
# --network host (Linux) because the analyzer binds 127.0.0.1 inside the
# container; `compose run` port mapping can't reach a loopback bind.
# Port defaults to 3400 (Next's own default :4000 clashes with the web/ app);
# override with `make analyze ANALYZE_PORT=<port>`.
ANALYZE_PORT?=3400
analyze:
	@docker rm -f communo-analyze >/dev/null 2>&1 || true
	@IMG=$$($(DOCKER_COMP) config --images | head -1); \
		docker run -d --rm --network host --name communo-analyze \
			-v "$(CURDIR)":/usr/src/app -w /usr/src/app \
			--env-file .env \
			-e ANALYZE_PORT=$(ANALYZE_PORT) \
			$$IMG pnpm analyze >/dev/null
	@echo "Bundle analyzer → http://localhost:$(ANALYZE_PORT) (ready in ~20s). Stop with: make analyze-stop"
analyze-stop:
	@docker rm -f communo-analyze >/dev/null 2>&1 || true

########################
## DEPS COMMANDS ####
########################
DEPS_TARGET?=latest

deps-update:
	@$(DOCKER_RUN) bash -c "DEPS_TARGET='$(DEPS_TARGET)' node scripts/deps-update.mjs"

pnpm-install:
	@$(PNPM) install

pnpm-add-dev: opt=-D
pnpm-add-dev: pnpm-add
pnpm-add:
	@$(PNPM) add $(opt) $(pkg)
pnpm-rm:
	@$(PNPM) remove $(opt) $(pkg)

########################
sentry-sourcemaps:
		$(PNPM) sentry:sourcemaps --auth-token="$(SENTRY_AUTH_TOKEN)"

chakra_typegen: theme_file ?= src/theme/index.ts
chakra_typegen: outdir ?= src/types
chakra_typegen:
	@$(DOCKER_RUN) sh -c "node node_modules/.bin/chakra typegen $(theme_file) --outdir $(outdir)"
chakra_typegen_help:
	@$(DOCKER_RUN) sh -c "node node_modules/.bin/chakra typegen --help"

chakra_snippets_add:
	@$(DOCKER_RUN) sh -c "node node_modules/.bin/chakra snippet add $(c)"
chakra_snippets:
	@$(DOCKER_RUN) sh -c "node node_modules/.bin/chakra snippet $(c)"

chakra_typegen_watch: theme_file ?= src/theme/index.ts
chakra_typegen_watch:
	@$(DOCKER_RUN) sh -c "node node_modules/.bin/chakra typegen $(theme_file) --watch"

########################
## I18N COMMANDS #######
########################
i18n_scan:
	@$(DOCKER_RUN) sh -c "CATALOG='$(CATALOG)' node scripts/scan-missing-translations.mjs"

trans_pull: DOCKER_COMPOSE_FILE = -f .docker/crowdin/docker-compose.yml
trans_push: DOCKER_COMPOSE_FILE = -f .docker/crowdin/docker-compose.yml
trans_push_translations: DOCKER_COMPOSE_FILE = -f .docker/crowdin/docker-compose.yml
trans_pull:
	$(CROWDIN) pull -T $(CROWDIN_API_TOKEN)
	$(CROWDIN) pull sources -T ${CROWDIN_API_TOKEN}

trans_push_source:
	$(CROWDIN) push sources -T ${CROWDIN_API_TOKEN}

trans_push_translations:
	$(CROWDIN) push translations -T $(CROWDIN_API_TOKEN)

trans_push: trans_push_source trans_push_translations

generate-certificate:
	openssl genrsa -out build/key.pem 2048
	openssl req -new -key build/key.pem -out build/csr.pem -subj "/CN=localhost"
	openssl x509 -req -days 365 -in build/csr.pem -signkey build/key.pem -out build/cert.pem

serve:
	serve -s build --ssl-cert build/cert.pem --ssl-key build/key.pem

check_api:
	@echo "\033[1m\033[33m✭ Communo ✭\033[0m\033[0m API check : ${DOCKER_API_ALIAS}..."
	@i=1; \
	while [ $$i -le 10 ]; do \
		${DOCKER_RUN} sh -c 'curl -fsS -I "http://$$DOCKER_API_ALIAS/" >/dev/null && curl -fsS -X POST "http://$$DOCKER_API_ALIAS/graphql" -H "Content-Type: application/json" -d "{\"query\":\"{ __typename }\"}" >/dev/null && curl -fsS -X POST "http://$$DOCKER_API_ALIAS/graphql" -H "Content-Type: application/json" -d "{\"query\":\"{ __schema { queryType { name } } }\"}" >/dev/null' && echo "API is operational." && exit 0; \
		printf "\rAttempt $$i failed. Retrying in 1 second..."; \
		sleep 1; \
		printf "\r%*s\r" $(shell tput cols) ""; \
		i=$$(($$i + 1)); \
	done; \
	echo "\033[1m\033[33mCommuno\033[0m\033[0m API is not operational even after 10 attempts. communo/api needs to be ran before front. Exiting..."; \
	exit 1

graphql_codegen: check_api
	@$(PNPM) exec graphql-codegen --config codegen-api.ts
graphql_codegen_watch: check_api
	@$(PNPM) exec graphql-codegen --config codegen-api.ts --watch

codegen:
	@$(PNPM) codegen

playwright:
	pnpm exec playwright $c

# Playwright e2e runs on the HOST (needs browsers), not in Docker.
# API must be up (fixtures reload). The front dev server is auto-started by
# the config unless E2E_NO_WEBSERVER=1 (set it when the front runs via `make up`).
PW_ARGS ?=
e2e: ## run the e2e suite (host); pass specs/flags via PW_ARGS=...
	pnpm exec playwright test $(PW_ARGS)
e2e_ui: ## open Playwright UI runner (watch mode, time-travel)
	pnpm exec playwright test --ui $(PW_ARGS)
e2e_headed: ## run the suite with a visible browser
	pnpm exec playwright test --headed $(PW_ARGS)
e2e_report: ## open the HTML report of the last run
	pnpm exec playwright show-report
e2e_install: ## install Playwright browsers (first time / CI)
	pnpm exec playwright install --with-deps
e2e_codegen: ## record a new test against the running app
	pnpm exec playwright codegen --ignore-https-errors http://localhost:3000

playwright_test: c=test --ui
playwright_test: playwright
playwright_generate: c=codegen --ignore-https-errors http://localhost:3000
playwright_generate: playwright
playwright_update:
	pnpm add -D @playwright/test@latest

##################################
## PREVIEW (prod env) COMMANDS ###
##################################
CLIENT_PREVIEW_PORT?=4173
preview: export DOCKER_COMPOSE_FILE=-f .docker/preview/compose.yaml
preview: stop ## run client preview
	@$(DOCKER_COMP) up --remove-orphans ${DOCKER_OPTS}
preview_stop: export DOCKER_COMPOSE_FILE=-f .docker/preview/compose.yaml
preview_stop: stop ## stop client preview
preview_logs: export DOCKER_COMPOSE_FILE=-f .docker/preview/compose.yaml
preview_logs: logs ## show preview logs

#######################
## STORYBOOK COMMANDS #
#######################
STORYBOOK_PORT?=6006
storybook: export DOCKER_COMPOSE_FILE=-f .docker/storybook/docker-compose.yaml
storybook: stop up storybook_open logs ## run storybook

storybook_stop: export DOCKER_COMPOSE_FILE=-f .docker/storybook/docker-compose.yaml
storybook_stop: stop ## stop storybook
storybook_logs: export DOCKER_COMPOSE_FILE=-f .docker/storybook/docker-compose.yaml
storybook_logs: logs ## stop storybook
storybook_open:
	open http://localhost:$(STORYBOOK_PORT)
