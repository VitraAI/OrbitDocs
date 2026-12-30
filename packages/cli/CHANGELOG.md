# @vitra-ai/orbitdocs

## 0.2.4

### Patch Changes

- b39813b: Security updates for the packages OrbitDocs builds on.

  - In an existing docs app, set `next` to `16.4.5` or later and `zod` to `^4.6.6`. Add the `overrides` that new projects get in `package.json`: they replace old versions of `cross-spawn`, `semver` and `js-yaml` that the SDK generator still asks for. Then run `npm install` and `npm audit fix`.
  - In a TypeScript SDK you already generated, set `tsup` to `^9.0.0`.
  - If you host the platform yourself, rebuild its image.

- Updated dependencies [5159a02]
- Updated dependencies [b39813b]
  - @vitra-ai/orbitdocs-openapi@0.2.4
  - @vitra-ai/orbitdocs-core@0.2.4
  - @vitra-ai/orbitdocs-auth@0.2.4
  - @vitra-ai/orbitdocs-ai@0.2.4

## 0.2.3

### Patch Changes

- 8176c1b: Move to esbuild 0.28, which fixes GHSA-g7r4-m6w7-qqqr (a Windows-only path traversal in
  esbuild's development server). OrbitDocs only uses esbuild's `build()`, so it was not exposed, but
  projects that install OrbitDocs no longer get a flagged esbuild.
- @vitra-ai/orbitdocs-ai@0.2.3
  - @vitra-ai/orbitdocs-auth@0.2.3
  - @vitra-ai/orbitdocs-core@0.2.3
  - @vitra-ai/orbitdocs-openapi@0.2.3

## 0.2.2

### Patch Changes

- d339829: Fix `orbitdocs extract` / `orbitdocs build` failing with "Unterminated string in JSON" when the extraction result is large (many APIs, many documentation gaps). The extractor child now exits only after its result has been flushed to stdout, and the CLI parses the result on the child's `close` event, after stdout has been read to the end, instead of on `exit`.
- @vitra-ai/orbitdocs-ai@0.2.2
  - @vitra-ai/orbitdocs-auth@0.2.2
  - @vitra-ai/orbitdocs-core@0.2.2
  - @vitra-ai/orbitdocs-openapi@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [cd9cbde]
  - @vitra-ai/orbitdocs-auth@0.2.1
  - @vitra-ai/orbitdocs-ai@0.2.1
  - @vitra-ai/orbitdocs-core@0.2.1
  - @vitra-ai/orbitdocs-openapi@0.2.1

## 0.2.0

### Minor Changes

- af6e32a: New `orbitdocs start` command: it serves the last build so you can check the production site before you deploy it, `out/` for a static build (under `output.basePath`, with `_redirects` and `404.html`) or `next start` for a server build. New docs apps get a matching `npm start` script.

### Patch Changes

- af6e32a: `orbitdocs init` now pins new docs apps to the CLI's own version (it always wrote `^0.1.0`), and `orbitdocs --version` prints the real version.
- Updated dependencies [af6e32a]
  - @vitra-ai/orbitdocs-openapi@0.2.0
  - @vitra-ai/orbitdocs-ai@0.2.0
  - @vitra-ai/orbitdocs-auth@0.2.0
  - @vitra-ai/orbitdocs-core@0.2.0

## 0.1.0

### Initial release

- `orbitdocs init`, `dev`, `build`, `extract`, `check` and `publish`.
- `orbitdocs sdk` (TypeScript with Hey API; Python, Go, Java, C# and PHP with OpenAPI Generator), `sdk test`, and CI workflows for GitHub and GitLab.
- `orbitdocs mock` (a mock server from the spec) and `orbitdocs lint` (Spectral).
- One Nest app can feed several API references: `@DocsOperation({ api: 'payments' })` puts a route in that API only (routes without `api` stay in every API). New `omitParameters` on an API removes parameters its callers never send, such as a tenant header that an API key makes unnecessary. `standardErrors` also takes `{ extra, descriptions }` in the config, e.g. `extra: ['429']` to document a rate limit on every operation.
- Several APIs from one Nest app are extracted together: the app is compiled once per project and booted once, and each API is filtered from that one document (`extractMany` in `@vitra-ai/orbitdocs-nestjs`). A site with many APIs builds much faster.
- New `apis[].groups` option: the order of an API's groups in the sidebar and reference. Groups not listed follow in the order their first operation appears.
