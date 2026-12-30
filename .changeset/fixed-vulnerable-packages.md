---
'@vitra-ai/orbitdocs': patch
'@vitra-ai/orbitdocs-core': patch
'@vitra-ai/orbitdocs-openapi': patch
'@vitra-ai/orbitdocs-nestjs': patch
'@vitra-ai/orbitdocs-next': patch
'@vitra-ai/orbitdocs-ui': patch
'@vitra-ai/orbitdocs-auth': patch
'@vitra-ai/orbitdocs-ai': patch
'@vitra-ai/orbitdocs-platform': patch
---

Security updates for the packages OrbitDocs builds on.

- In an existing docs app, set `next` to `16.4.5` or later and `zod` to `^4.6.6`. Add the `overrides` that new projects get in `package.json`: they replace old versions of `cross-spawn`, `semver` and `js-yaml` that the SDK generator still asks for. Then run `npm install` and `npm audit fix`.
- In a TypeScript SDK you already generated, set `tsup` to `^9.0.0`.
- If you host the platform yourself, rebuild its image.
