# whatsapp-bot

WhatsApp bot: **TypeScript + Baileys**. `stiker` / `sticker` reply → sticker with **complete metadata**. Photo, GIF, and **video** inputs. Video sticker (WebM + audio) when input is video.

## Requirements
- Node.js >= 24
- [ffmpeg](https://ffmpeg.org/) on PATH (or `FFMPEG_PATH`) for video stickers

## Setup
```sh
npm install
cp .env.example .env   # optional
npm run dev            # scan QR (WhatsApp > Linked Devices)
```
Auth state: `auth/` (gitignored).

## Usage
Reply to a photo/video with `stiker`, or send photo/video with caption `stiker`.

### Sticker creation flags
- **Aliases:** `stiker`, `sticker`, `/stiker`, `/sticker`.
- **Per message:** `stiker <name>` → per-sticker `name`. Remaining words are joined. Example: `stiker kucing`.
- **Input:** reply to **photo / GIF / video**, or send photo/video with the command as caption. Photo/GIF → WebP sticker; **video → WebM + Opus audio**, 512×512, ≤10s.
- **No `--video`, `--author`, `--package`, `--emojis`, `--id`, `--output`, `--format` flags.** Video is automatic; metadata isn't set per message except `name`.
- **Defaults (env):** `STICKER_NAME`, `STICKER_AUTHOR`, `STICKER_PACKAGE_NAME`, `STICKER_PACKAGE_ID`, `FFMPEG_PATH`, `AUTH_DIR`, `LOG_LEVEL`. `stiker <name>` overrides `STICKER_NAME`.
- **Generated:** per-sticker `id` = `randomUUID()`, `photo` = SHA-256 of source, `emojis` = `[]`, `author` = `STICKER_AUTHOR`, `package` = `STICKER_PACKAGE_NAME`, `package-id` = `STICKER_PACKAGE_ID`. `androidAppStoreLink` / `iosAppStoreLink` not set.

## Sticker metadata
Complete per-sticker metadata, embedded in WebP **EXIF** `WA` tag (JSON) for `.webp`; returned for `.webm`.
Standard WhatsApp keys: `sticker-pack-id`, `sticker-pack-name`, `sticker-pack-publisher`, `emojis`, `android-app-store-link`, `ios-app-store-link`.
Per-sticker keys: `sticker-id`, `sticker-name`, `sticker-photo`, `sticker-package`, `sticker-package-id`, `sticker-author`, `id`, `name`, `photo`, `author`, `package`, `package-id`.
Read back with `extractMetadata` from `wa-sticker-formatter`.
`.webm` video stickers can't carry the WebP EXIF tag; metadata is returned in `metadata`/`exif`. See `src/sticker/`.

## Scripts
`npm run dev` · `npm run typecheck` · `npm run build` · `npm start` · `npm test`

## Env
`AUTH_DIR` `LOG_LEVEL` `FFMPEG_PATH` `STICKER_NAME` `STICKER_AUTHOR` `STICKER_PACKAGE_NAME` `STICKER_PACKAGE_ID`. See `.env.example`.

## Versioning
Semantic Versioning + Keep a Changelog. No commits/pushes without permission. See `docs/VERSIONING.md`. Current `0.1.0`.
