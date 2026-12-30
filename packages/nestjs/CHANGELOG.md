# @vitra-ai/orbitdocs-nestjs

## 0.2.4

### Patch Changes

- b39813b: Security updates for the packages OrbitDocs builds on.

  - In an existing docs app, set `next` to `16.4.5` or later and `zod` to `^4.6.6`. Add the `overrides` that new projects get in `package.json`: they replace old versions of `cross-spawn`, `semver` and `js-yaml` that the SDK generator still asks for. Then run `npm install` and `npm audit fix`.
  - In a TypeScript SDK you already generated, set `tsup` to `^9.0.0`.
  - If you host the platform yourself, rebuild its image.

- Updated dependencies [5159a02]
- Updated dependencies [b39813b]
  - @vitra-ai/orbitdocs-openapi@0.2.4
  - @vitra-ai/orbitdocs-auth@0.2.4
  - @vitra-ai/orbitdocs-ai@0.2.4

## 0.2.3

### Patch Changes

- @vitra-ai/orbitdocs-ai@0.2.3
  - @vitra-ai/orbitdocs-auth@0.2.3
  - @vitra-ai/orbitdocs-openapi@0.2.3

## 0.2.2

### Patch Changes

- d339829: Fix `orbitdocs extract` / `orbitdocs build` failing with "Unterminated string in JSON" when the extraction result is large (many APIs, many documentation gaps). The extractor child now exits only after its result has been flushed to stdout, and the CLI parses the result on the child's `close` event, after stdout has been read to the end, instead of on `exit`.
- @vitra-ai/orbitdocs-ai@0.2.2
  - @vitra-ai/orbitdocs-auth@0.2.2
  - @vitra-ai/orbitdocs-openapi@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [cd9cbde]
  - @vitra-ai/orbitdocs-auth@0.2.1
  - @vitra-ai/orbitdocs-ai@0.2.1
  - @vitra-ai/orbitdocs-openapi@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [af6e32a]
  - @vitra-ai/orbitdocs-openapi@0.2.0
  - @vitra-ai/orbitdocs-ai@0.2.0
  - @vitra-ai/orbitdocs-auth@0.2.0

## 0.1.0

### Initial release

- `@DocsOperation` and `@DocsContent` decorators, and spec extraction from a Nest app (preview mode, no database needed).
- `mountOrbitDocs()` serves the docs site from the Nest app, with private docs and Ask AI on the same server.
- One Nest app can feed several API references: `@DocsOperation({ api: 'payments' })` puts a route in that API only (routes without `api` stay in every API). New `omitParameters` on an API removes parameters its callers never send, such as a tenant header that an API key makes unnecessary. `standardErrors` also takes `{ extra, descriptions }` in the config, e.g. `extra: ['429']` to document a rate limit on every operation.
- Several APIs from one Nest app are extracted together: the app is compiled once per project and booted once, and each API is filtered from that one document (`extractMany` in `@vitra-ai/orbitdocs-nestjs`). A site with many APIs builds much faster.
- Extraction sets `ORBITDOCS_EXTRACT=1` while it loads your Nest module, so the app can skip startup-only checks such as config validation that needs real secrets.
