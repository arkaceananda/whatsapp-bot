# Versioning

- **Semantic Versioning** `MAJOR.MINOR.PATCH`. Current: `0.1.0`.
  - MAJOR: breaking changes (command names, metadata keys, output format, env names).
  - MINOR: backward-compatible features.
  - PATCH: backward-compatible fixes.
- **Keep a Changelog** in `CHANGELOG.md`; update `Unreleased`, move to a version on release.
- Git: `git init`, default branch **`main`** (production-ready); feature branches `feat/…`, fixes `fix/…`, releases `release/…`. No direct work on `main`. Tags `vX.Y.Z` on release.
- **No commits or pushes without explicit permission.** Design docs are written to disk, not committed. No `git push`.
- `auth/`, `node_modules/`, `dist/`, `.env`, temp stickers are gitignored; never commit secrets/session keys.
- `package.json` `version` mirrors released version. Metadata key changes are breaking → MAJOR.
