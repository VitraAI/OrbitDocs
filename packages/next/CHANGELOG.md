# @vitra-ai/orbitdocs-next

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
  - @vitra-ai/orbitdocs-ui@0.2.4
  - @vitra-ai/orbitdocs-auth@0.2.4
  - @vitra-ai/orbitdocs-ai@0.2.4

## 0.2.3

### Patch Changes

- @vitra-ai/orbitdocs-ai@0.2.3
  - @vitra-ai/orbitdocs-auth@0.2.3
  - @vitra-ai/orbitdocs-core@0.2.3
  - @vitra-ai/orbitdocs-openapi@0.2.3
  - @vitra-ai/orbitdocs-ui@0.2.3

## 0.2.2

### Patch Changes

- @vitra-ai/orbitdocs-ai@0.2.2
  - @vitra-ai/orbitdocs-auth@0.2.2
  - @vitra-ai/orbitdocs-core@0.2.2
  - @vitra-ai/orbitdocs-openapi@0.2.2
  - @vitra-ai/orbitdocs-ui@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [cd9cbde]
  - @vitra-ai/orbitdocs-auth@0.2.1
  - @vitra-ai/orbitdocs-ai@0.2.1
  - @vitra-ai/orbitdocs-core@0.2.1
  - @vitra-ai/orbitdocs-openapi@0.2.1
  - @vitra-ai/orbitdocs-ui@0.2.1

## 0.2.0

### Patch Changes

- af6e32a: The landing page terminal no longer shows a scrollbar under long commands. They still scroll sideways, and keyboard users can focus the terminal to scroll it with the arrow keys.
- Updated dependencies [af6e32a]
- Updated dependencies [af6e32a]
- Updated dependencies [af6e32a]
  - @vitra-ai/orbitdocs-ui@0.2.0
  - @vitra-ai/orbitdocs-openapi@0.2.0
  - @vitra-ai/orbitdocs-ai@0.2.0
  - @vitra-ai/orbitdocs-auth@0.2.0
  - @vitra-ai/orbitdocs-core@0.2.0

## 0.1.0

### Initial release

- `withOrbitDocs()` Next.js plugin and the docs app's routes: guides (MDX), API reference, API client, `llms.txt`, Markdown twins of every page; static export, server mode (`proxy.ts`) or served by Nest.
- Fumadocs layouts (docs, notebook, flux, glass, home) driven by the config, and `lib/overrides.tsx` (`OrbitOverrides`) for React-only options.
- Animated landing-page components: `Hero` (with `logo` and `footnote`), `Section`, `Features`, `Bento`, `CodeShowcase`, `Terminal`, `Flow`, `Stats`, `Logos`, `Showcase`, `BrowserFrame`, `Comparison`, `CallToAction` and `SiteFooter` (columns, social links and a "Built by" credit).
- Reference pages render one operation and load the rest by group, so large APIs stay small per page.
- Private docs in static builds: reader variants of the sidebar, search index, API menu and specs.
- GitHub-style alerts and extra content per API operation (`content/reference/<api>/<op>.mdx`).
- New `send` option on each API (`apis[].send`, default `true`): set it to `false` to stop readers from sending that API's requests from the docs, for example for a demo API with no live server. Test Request and Send are disabled with a short reason (`sendDisabledMessage`), while code samples and Copy as cURL keep working.
- - New `navigation.apiSwitcher` option (default `sidebar`): with several APIs, the reference sidebar's title is a select of the APIs, and "API Reference" in the top bar links to the first API. `menu` keeps the top-bar menu of every API. - The API client's collections are a tree: each collection and folder opens and closes, shows its number of requests, and remembers its state in the browser. Only the open request's folder is expanded at first; a search expands every match, and one button collapses or expands every folder. - Browsers and password managers no longer autofill the reference filter or the API client's search fields. API keys and other secrets are masked with CSS instead of password fields, which made browsers treat the page as a login form. - The API client seeds one environment per server, shared by every API on it, instead of one copy per API. Copies saved by earlier versions fold into it, keeping the values the reader typed. - Long examples and inline code (tokens, keys, URLs) wrap in the reference instead of making the page scroll sideways.
