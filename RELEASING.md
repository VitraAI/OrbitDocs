# Releasing OrbitDocs

## npm packages

The eight npm packages (`@vitra-ai/orbitdocs` and `@vitra-ai/orbitdocs-*`) are released together, with one version, by
[Changesets](https://github.com/changesets/changesets) and the `Release` workflow
(`.github/workflows/release.yml`).

1. Every pull request with a change users will notice adds a changeset: `pnpm changeset`.
2. When changesets reach `main`, the workflow opens or updates a **chore: version packages** pull
   request. It bumps the versions, writes each package's `CHANGELOG.md` and rebuilds the
   [Changelog page](apps/docs/content/help/changelog.mdx).
3. Merging that pull request publishes the packages to npm with
   [provenance](https://docs.npmjs.com/generating-provenance-statements) and creates GitHub releases.

Pull requests opened by the workflow don't trigger the `CI` workflow (a GitHub rule for
`GITHUB_TOKEN`). Close and reopen the version pull request to run CI on it.

### The npm token

Publishing is always on: every run on `main` publishes the package versions that aren't on npm
yet, and does nothing when there are none. It needs one secret:

1. On npmjs.com, make sure the publishing account is a member of the `vitra-ai` organization with
   publish rights on the `@vitra-ai` scope.
2. Create a **granular access token** with read and write access to the `@vitra-ai` scope (it covers
   `@vitra-ai/orbitdocs` and the `@vitra-ai/orbitdocs-*` packages, including ones not published yet).
   Allow it to bypass two-factor authentication: the workflow can't enter a one-time code.
3. In GitHub, **Settings → Secrets and variables → Actions → Secrets**: `NPM_TOKEN` = the token.

Without the secret, the publish step fails on every push to `main` that has no pending changesets.

### After the first publish: trusted publishing

Once each package exists on npm, switch from the token to
[trusted publishing](https://docs.npmjs.com/trusted-publishers): on each package's npm settings page,
add GitHub Actions as a trusted publisher (organization `VitraAI`, repository `OrbitDocs`, workflow
`release.yml`). Then delete the `NPM_TOKEN` secret.

## The self-hosted platform

`apps/platform` is private and not published to npm. It is versioned by the same changesets and gets
its own `CHANGELOG.md`; operators update with `git pull` and `docker compose up -d --build`.

## The documentation site (Vercel)

`apps/docs` is a static export. Vercel builds and serves it at https://orbitdocs.vitra.ai (project
`orbit-docs`), but never deploys on its own: [`apps/docs/vercel.json`](apps/docs/vercel.json) turns
its Git deployments off, so a push or a pull request deploys nothing. Someone with write access
starts each deploy in the **Actions** tab, from `main`:

| Workflow               | What it does                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| **Deploy docs site**   | Builds the latest `main` commit and puts it live                                                 |
| **Rollback docs site** | Goes back to an earlier deployment without a rebuild. `to` picks one; empty means the one before |

Publishing the npm packages doesn't deploy the site: run **Deploy docs site** after a release, so
its Changelog page is up to date.

### Setup

1. The Vercel project is linked to `VitraAI/OrbitDocs`, with **Root Directory** `apps/docs`,
   **Include files outside the root directory** on (the build uses the workspace packages) and
   **Framework Preset** Other. Install, build and output come from `vercel.json`.
2. In GitHub, **Settings → Secrets and variables → Actions**: the secret `VERCEL_TOKEN` (a token of a
   member of the Vercel team) and the variables `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.

### The demo API

The demo API on the site is a snapshot of the sample app's spec, `apps/docs/demo/travel.json`. After
changing `examples/nest-sample`, run `pnpm --filter @vitra-ai/orbitdocs-docs demo:sync` and commit the snapshot;
CI fails while it is out of date.
