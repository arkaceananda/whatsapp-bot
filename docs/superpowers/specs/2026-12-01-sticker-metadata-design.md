# Design: TypeScript + Baileys WhatsApp bot with complete sticker metadata

Date: 2026-12-01 · Status: approved (rest), metadata clarified by user · Ponytail minimal.

## Intent / why
Single WhatsApp bot (`stiker` command) producing stickers whose metadata is complete. User clarified "metadata lengkap" = per-sticker **identifier** + **name** + **photo** + **author** + **package**, with **photo and video** inputs; on latest WhatsApp, **video stickers can carry audio**, wanted if possible.

## Goals
- TS strict + Baileys. Photo/GIF → WebP sticker; video → video sticker.
- Complete metadata: standard WhatsApp keys + per-sticker keys.
- Professional version control (`@version-control-strategy`); **no commit/push without permission**.

## Non-goals / anti-goals
- No sticker-pack message packing, no DB, no extra commands, no queue.
- Not verified against live WhatsApp; only typecheck + build + local generation + tests.

## Approaches
1. **wa-sticker-formatter + node-webpmux re-embed (chosen, WebP)**: render 512×512 WebP; rewrite EXIF `WA` JSON adding per-sticker keys. Smallest.
2. sharp + node-webpmux fully manual — more code, no gain.
3. raw WebP — rejected (no metadata).
Video sticker: **ffmpeg → 512×512 WebM VP9/VP8 + Opus audio**, best-effort; WebM can't carry WebP EXIF (metadata returned in fields). Not guaranteed by Baileys live.

## How
- `src/sticker/metadata.ts` `StickerMetadata`, `toStickerExifJson`, `buildWhatsAppExif`.
- `createSticker` (WebP+EXIF), `createVideoSticker` (WebM+audio, ffmpeg), `sendSticker`, `StickerOutput` discriminated union.
- Baileys: `makeWASocket`, `useMultiFileAuthState`, `fetchLatestBaileysVersion`, `DisconnectReason`, `downloadMediaMessage`, `getContentType`. QR via `qrcode-terminal`. `pino`. No `as`, strict TS.
- Env: `STICKER_*`, `AUTH_DIR`, `FFMPEG_PATH`, `LOG_LEVEL`.

## Metadata keys
Standard: `sticker-pack-id`, `sticker-pack-name`, `sticker-pack-publisher`, `emojis`, `android-app-store-link`, `ios-app-store-link`.
Per-sticker: `sticker-id`, `sticker-name`, `sticker-photo`, `sticker-package`, `sticker-package-id`, `sticker-author`, `id`, `name`, `photo`, `author`, `package`, `package-id`, + `extra`.

## Left to builder
Exact per-sticker `name` source; app-store links; emoji categories; live WhatsApp verification.

## Verification
`npm run typecheck`, `npm run build`, `npm test`, local ffprobe for WebM + `extractMetadata` for WebP.
