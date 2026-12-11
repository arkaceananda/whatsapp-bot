import { createHash } from 'node:crypto';
import WebP from 'node-webpmux';
import { Sticker, StickerTypes } from 'wa-sticker-formatter';
import { buildWhatsAppExif, toStickerExifJson, type StickerMetadata } from './metadata.js';

/** Anything wa-sticker-formatter can turn into a sticker. */
export type StickerInput = Buffer | Uint8Array | string;

/** Photo / GIF / video sticker as an animated WebP with complete EXIF metadata. */
export interface WebpSticker {
  readonly kind: 'webp';
  readonly buffer: Buffer;
  readonly mimetype: 'image/webp';
  readonly isAnimated: boolean;
  readonly width: number;
  readonly height: number;
  readonly metadata: StickerMetadata;
  readonly exif: Readonly<Record<string, unknown>>;
}

/**
 * Build a WhatsApp sticker (512x512 WebP) with complete metadata.
 *
 * Photo, GIF, and video inputs all work. `wa-sticker-formatter` renders the
 * canvas (and converts video/GIF to animated WebP); we then (re)write the
 * EXIF `WA` tag so per-sticker identifier / name / photo / package fields are
 * guaranteed present.
 */
export async function createSticker(input: StickerInput, meta: StickerMetadata): Promise<WebpSticker> {
  const rendered = await new Sticker(input, {
    pack: meta.packageName,
    author: meta.author,
    id: meta.packageId,
    categories: [...(meta.emojis ?? [])],
    type: StickerTypes.FULL,
    quality: 100,
    ...(meta.androidAppStoreLink !== undefined ? { androidAppStoreLink: meta.androidAppStoreLink } : {}),
    ...(meta.iosAppStoreLink !== undefined ? { iosAppStoreLink: meta.iosAppStoreLink } : {}),
  }).toBuffer();

  const image = new WebP.Image();
  await image.load(rendered);
  image.exif = buildWhatsAppExif(meta);
  const buffer = await image.save(null, { exif: true });

  return {
    kind: 'webp',
    buffer,
    mimetype: 'image/webp',
    isAnimated: image.hasAnim,
    width: image.width,
    height: image.height,
    metadata: meta,
    exif: toStickerExifJson(meta),
  };
}

/** Stable source id helper (e.g. hash of input bytes for `photo`). */
export function sourceHash(input: StickerInput): string {
  const buf = typeof input === 'string' ? Buffer.from(input) : Buffer.from(input);
  return createHash('sha256').update(buf).digest('hex');
}
