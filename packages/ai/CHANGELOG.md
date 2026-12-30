# @vitra-ai/orbitdocs-ai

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

## 0.2.3

### Patch Changes

- @vitra-ai/orbitdocs-auth@0.2.3
  - @vitra-ai/orbitdocs-openapi@0.2.3

## 0.2.2

### Patch Changes

- @vitra-ai/orbitdocs-auth@0.2.2
  - @vitra-ai/orbitdocs-openapi@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [cd9cbde]
  - @vitra-ai/orbitdocs-auth@0.2.1
  - @vitra-ai/orbitdocs-openapi@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [af6e32a]
  - @vitra-ai/orbitdocs-openapi@0.2.0
  - @vitra-ai/orbitdocs-auth@0.2.0

## 0.1.0

### Initial release

- Ask AI: streamed, cited answers from the docs with OpenAI, Anthropic, Google or any OpenAI-compatible provider; only pages the reader may open are used.
- Docs MCP server (`/mcp`) and one MCP server per API (`/mcp/<api>`) whose tools call the API with the client's credentials.
- A provider failure is reported to the reader as an error with its HTTP status, never as an empty answer.
