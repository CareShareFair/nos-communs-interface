<img src="public/communo-yellow-banner-en.svg" alt="Communo"/>

Communo is a [free GPL3 licensed](LICENSE.md) platform developed to offer communities tools to develop solidarity and in particular the pooling
of goods & services. The project can accept donations to sustain its work, but it can't seek to make a profit by selling
services, by charging for enhancements or add-ons, or by other means.

> This project uses **Vite** for blazing fast development and **React Router v7** for modern routing.

To make this `front` app works fully, you'll have to run the server side first 👉️ [communo/api](https://gitlab.com/communo/api).

## Installation

Check the `.env` file to be sure the `VITE_API_URL` is correct (need to relates to your [api installation](https://gitlab.com/communo/api)).

```bash
pnpm install
pnpm start
```

## Network creation wizard — community import file

The network creation assistant accepts **`.xlsx`** or **`.csv`** files whose **first sheet** has a header row. The only required column is **`slug`** (case-insensitive). Each following row lists one community slug to attach to the new network. Empty slug cells are skipped; duplicate slugs are deduplicated.

## Technology Stack

- **Build Tool**: Vite 7
- **Framework**: React 19.1
- **Routing**: React Router v7
- **Testing**: Vitest
- **Styling**: Chakra UI v3 + SCSS
- **State Management**: Apollo Client + Zustand
- **Languages**: TypeScript

## Storybook

```shell
pnpm storybook
```

## Available Scripts

In the project directory, you can run:

### `pnpm start`

Runs the app in development mode using **Vite**.
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload automatically when you make edits with **Hot Module Replacement (HMR)**.
You will also see any lint errors in the console.

### `pnpm build`

Builds the app for production to the `build` folder using **Vite**.
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.
Your app is ready to be deployed!

### `pnpm test`

Launches **Vitest** test runner in watch mode.

### `pnpm preview`

Locally preview the production build using Vite's preview server.

### `pnpm lint`

Runs ESLint to check code quality and fix auto-fixable issues.

### `pnpm format`

Runs Prettier to format code according to project standards.

### `pnpm codegen`

Generates TypeScript types from GraphQL schema and operations.

### `pnpm codegen-watch`

Runs the GraphQL code generator in watch mode.

## Development Features

- ⚡️ **Ultra-fast HMR** with Vite (< 200ms updates)
- 🔥 **Fast builds** (4-6x faster than webpack)
- 📦 **Optimized chunks** with manual splitting
- 🎯 **Smart dependency optimization**
- 🔧 **Modern ESM support**
- 🛠️ **Enhanced developer experience**

## Learn More

To learn React, check out the [React documentation](https://reactjs.org/).
To learn about Vite, check out the [Vite documentation](https://vitejs.dev/).
To learn about React Router v7, check out the [React Router documentation](https://reactrouter.com/).
