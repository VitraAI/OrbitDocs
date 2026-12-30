# @vitra-ai/orbitdocs-platform

## 0.1.5

### Patch Changes

- b39813b: Security updates for the packages OrbitDocs builds on.

  - In an existing docs app, set `next` to `16.4.5` or later and `zod` to `^4.6.6`. Add the `overrides` that new projects get in `package.json`: they replace old versions of `cross-spawn`, `semver` and `js-yaml` that the SDK generator still asks for. Then run `npm install` and `npm audit fix`.
  - In a TypeScript SDK you already generated, set `tsup` to `^9.0.0`.
  - If you host the platform yourself, rebuild its image.

- 5159a02: An upload fails with a clear error when the platform can't save one of its files, for example on a full disk. Before, the site went live without that file.
- Updated dependencies [5159a02]
- Updated dependencies [b39813b]
  - @vitra-ai/orbitdocs-openapi@0.2.4
  - @vitra-ai/orbitdocs-auth@0.2.4
  - @vitra-ai/orbitdocs-ai@0.2.4

## 0.1.4

### Patch Changes

- @vitra-ai/orbitdocs-ai@0.2.3
  - @vitra-ai/orbitdocs-auth@0.2.3
  - @vitra-ai/orbitdocs-openapi@0.2.3

## 0.1.3

### Patch Changes

- @vitra-ai/orbitdocs-ai@0.2.2
  - @vitra-ai/orbitdocs-auth@0.2.2
  - @vitra-ai/orbitdocs-openapi@0.2.2

## 0.1.2

### Patch Changes

- Updated dependencies [cd9cbde]
  - @vitra-ai/orbitdocs-auth@0.2.1
  - @vitra-ai/orbitdocs-ai@0.2.1
  - @vitra-ai/orbitdocs-openapi@0.2.1

## 0.1.1

### Patch Changes

- Updated dependencies [af6e32a]
  - @vitra-ai/orbitdocs-openapi@0.2.0
  - @vitra-ai/orbitdocs-ai@0.2.0
  - @vitra-ai/orbitdocs-auth@0.2.0

## 0.1.0

### Initial release

- Self-hosted platform: a dashboard with projects, production and preview deployments, rollback, an API registry with lint, analytics and an audit log.
- Git sync with GitHub and GitLab (including self-managed), with a build queue on pg-boss, commit statuses and preview comments.
- Team roles, invitations, password and SSO sign-in, and SCIM provisioning.
- Custom domains with automatic TLS (Caddy), and Docker Compose deployment.
- Encrypted per-project build variables and site environment variables; hosted sites never see the platform's own environment.
- Hosted sites can't reach private, loopback or link-local addresses; `SITE_OUTBOUND_ALLOW` lists the exceptions.
