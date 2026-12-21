import type { CodegenConfig } from '@graphql-codegen/cli'

/**
 * Schema URL for GraphQL codegen (see `make graphql_codegen` in front/Makefile).
 * Documents are validated against this endpoint: if it lags your branch (e.g. remote
 * host while local PHP already exposes new fields), set `GRAPHQL_SCHEMA_URL` or
 * point `DOCKER_API_ALIAS` at the stack that runs your current back (from the
 * `node` container, the API service is often reachable as `http://php/graphql`).
 */
const config: CodegenConfig = {
  overwrite: true,
  schema:
    process.env.GRAPHQL_SCHEMA_URL ??
    `http://${process.env.DOCKER_API_ALIAS ?? 'localhost:4242'}/graphql`,
  documents: ['src/**/*.{ts,tsx,graphql}', '!src/graphql/api/generated.ts'],
  generates: {
    'src/graphql/api/generated.ts': {
      config: {
        maybeValue: 'T',
        // Input fields accept an explicit `null` (not just omission) so flows
        // that clear a value can send it (e.g. stock = null = unlimited).
        // Scoped to inputs to keep `maybeValue: 'T'` for outputs (small blast radius).
        inputMaybeValue: 'T | null',
        gqlImport: 'gql#@apollo/client',
        useTypeImports: true,
      },
      plugins: ['typescript', 'typescript-operations', 'typed-document-node'],
    },
  },
}

export default config
