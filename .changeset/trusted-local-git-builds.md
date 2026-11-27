---
'@vitra-ai/orbitdocs-platform': minor
---

The platform requires operator opt-in before running Git build commands in its container. Build in a separate CI runner and use `orbitdocs publish` to upload the result. Operators who trust all build inputs can enable local builds with `ENABLE_TRUSTED_GIT_BUILDS=true`.

The dashboard shows when Git builds are disabled. The platform acknowledges valid build webhooks without queuing work, and interrupted jobs follow the current build policy when retried.
