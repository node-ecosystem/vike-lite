# Monorepo of Vike Lite

**Vike Lite** (pronounced _/vaɪk laɪt/_) is a _fast_ web framework inspired by [Vike](https://vike.dev). Under the hood, it's a [Vite](https://vite.dev) plugin that handles Server-Side Rendering (SSR) and Static Site Generation (SSG).

### ✨ Features
- 🪶 **Light**: zero dependencies and only essential validations
- 🧩 **UI agnostic**: adapters for React, SolidJS, Svelte and Vue
- ⚖️ **Familiar**: similar to Vike ([see the differences](packages/vike-lite/doc/differences/INDEX.md))

Requires Vite `>=8` and Node.js `^20.19.0 || >=22.12.0`.

### 📦 Packages
| Package | Description | Inspiration | Migration
| - | - | - | -
| [vike-lite](packages/vike-lite) | Core | [vike](https://github.com/vikejs/vike) | [From `vike`](./packages/vike-lite/doc/MIGRATION.md)
| [vike-lite-react](packages/vike-lite-react) | UI adapter for [React](https://react.dev) | [vike-react](https://github.com/vikejs/vike-react) | [From `vike-react`](./packages/vike-lite-react/doc/MIGRATION.md)
| [vike-lite-solid](packages/vike-lite-solid) | UI adapter for [SolidJS](https://www.solidjs.com) | [vike-solid](https://github.com/vikejs/vike-solid) | [From `vike-solid`](./packages/vike-lite-solid/doc/MIGRATION.md)
| [vike-lite-svelte](packages/vike-lite-svelte) | UI adapter for [Svelte](https://svelte.dev) | [vike-svelte](https://github.com/brandonxiang/vike-svelte) | [From `vike-svelte`](./packages/vike-lite-svelte/doc/MIGRATION.md)
| [vike-lite-vue](packages/vike-lite-vue) | UI adapter for [Vue](https://vuejs.org) | [vike-vue](https://github.com/vikejs/vike-vue) | [From `vike-vue`](./packages/vike-lite-vue/doc/MIGRATION.md)

### 📚 Templates
- [Vike Lite + React + daisyUI + Hono](https://github.com/templates-ecosystem/template-vike-lite-react-daisyui-hono)
- [Vike Lite + SolidJS + daisyUI + Hono](https://github.com/templates-ecosystem/template-vike-lite-solid-daisyui-hono)
- [Vike Lite + Svelte + daisyUI + Hono](https://github.com/templates-ecosystem/template-vike-lite-svelte-daisyui-hono)
- [Vike Lite + Vue + daisyUI + Hono](https://github.com/templates-ecosystem/template-vike-lite-vue-daisyui-hono)

### 🔍 Feature Requests
[Create an issue](https://github.com/node-ecosystem/vike-lite/issues/new) if you need:
- a new feature
- a port of a feature from [Vike](https://vike.dev)

### 🫶 Contribution
Want to contribute to the project? Clone the repository and install the dependencies (the repo uses Yarn 4 with Plug'n'Play):
```sh
git clone https://github.com/node-ecosystem/vike-lite.git
cd vike-lite
yarn
```

#### 🗂️ Codebase
```
packages/
├── vike-lite/              # Core
│   ├── src/
│   │   ├── vite/           # Vite plugin
│   │   ├── server/         # renderPage(), redirect() and render()
│   │   ├── client/         # Client router: navigate() and reload()
│   │   ├── shared/         # State and helpers shared across modules
│   │   ├── utils/          # Route generation, context serialization, FOUC styles
│   │   └── __internal/     # Entry points consumed by the UI adapters
│   ├── doc/                # Documentation
│   └── test/
└── vike-lite-{react,solid,svelte,vue}/    # UI adapters
    └── src/
        ├── hooks/          # useData(), usePageContext(), …
        ├── shared/         # Global context
        └── __internal/     # Client and server renderers
```

#### 🛠️ Development
| Command | Description
| - | -
| `yarn build` | Build all packages
| `yarn test` | Run all tests
| `yarn tsc` | Type-check all packages
| `yarn lint` | Lint the TypeScript files

To target a single package, use `yarn build:<name>`, `yarn test:<name>` or `yarn lint:<name>`, where `<name>` is `core`, `react`, `solid`, `svelte` or `vue` (`svelte` has no tests yet).

> 💡 Run `yarn build` first: the adapters import `vike-lite` from its build output (`dist`).

#### 📝 Commits and Releases
Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), scoped to the package name (e.g. `fix(vike-lite-react): …`). They determine the next version:

| Commit | Version bump
| - | -
| `type!:` (breaking change) | Major
| `feat` | Minor
| `fix`, `perf`, `refactor` | Patch

Maintainers run `yarn release` (or `yarn release <package>`) to bump, commit and push. A `release(<package>): vX.Y.Z` commit on `master` publishes the package to npm and creates its GitHub release.

### 📜 License

[MIT](LICENSE)
