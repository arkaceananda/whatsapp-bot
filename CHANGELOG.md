# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning: [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-01
### Added
- TypeScript + Baileys WhatsApp bot skeleton (QR login, multi-file auth, reconnect).
- `stiker` / `sticker` command: photo + GIF + video → sticker.
- Complete per-sticker metadata in WebP EXIF `WA` tag (standard + per-sticker keys), readable via `extractMetadata`.
- Video sticker output: 512×512 WebM (VP9/VP8 + Opus audio, ≤10s) when input is video. (WebM cannot carry WebP EXIF; metadata returned in `metadata`/`exif`.)
- `node:test` checks for metadata + WebP EXIF embedding.
- Project docs, `.env.example`, `.gitignore`, versioning policy. No commits/pushes without permission.
- Sticker creation flags + troubleshooting docs.

### Fixed
- QR pairing: `fetchLatestWaWebVersion()` + `Browsers.ubuntu('Chrome')` instead of `fetchLatestBaileysVersion()`.
- `npm run dev`: `npm run build && node dist/index.js` instead of native TS `.js`→`.ts` resolution.
