# @vitra-ai/orbitdocs-auth

## 0.2.4

### Patch Changes

- b39813b: Security updates for the packages OrbitDocs builds on.

  - In an existing docs app, set `next` to `16.4.5` or later and `zod` to `^4.6.6`. Add the `overrides` that new projects get in `package.json`: they replace old versions of `cross-spawn`, `semver` and `js-yaml` that the SDK generator still asks for. Then run `npm install` and `npm audit fix`.
  - In a TypeScript SDK you already generated, set `tsup` to `^9.0.0`.
  - If you host the platform yourself, rebuild its image.

## 0.2.3

No changes in this release.

## 0.2.2

No changes in this release.

## 0.2.1

### Patch Changes

- cd9cbde: `react` is now a peer dependency (`^18.0.0 || ^19.0.0`) instead of a hard `^19.3.0` dependency. The hard dependency could lift a host app's `react` above its `react-dom`, and `react-dom/server` refuses to run when the two differ.

## 0.2.0

No changes in this release.

## 0.1.0

### Initial release

- Private docs: sign-in with Google, Microsoft Entra ID, Okta, Auth0, Clerk or Keycloak (OpenID Connect), or reuse of the product's own Supabase, Clerk, Firebase or Appwrite session.
- Groups from emails, domains and IdP groups; path rules plus page and API constraints, where the stricter rule always wins.
- Personalization hook, audit trail (file or webhook), and handlers for Express, Nest, Next and edge runtimes.
- A `fetch` option that every outbound request uses, so a host can restrict where requests go.
