/**
 * Complete per-sticker metadata.
 *
 * WhatsApp reads a small set of `sticker-pack-*` keys from a sticker's WebP EXIF
 * chunk. We always emit those, plus per-sticker identifier fields
 * (`sticker-id`, `sticker-name`, `sticker-photo`, `sticker-package`, ...).
 * WhatsApp ignores keys it does not know; `extractMetadata` / `parseExif`
 * return them. See `wa-sticker-formatter` `IRawMetadata`.
 */

/** Unique metadata for one sticker. */
export interface StickerMetadata {
  /** Unique identifier per sticker. */
  readonly id: string;
  /** Nama stiker. */
  readonly name: string;
  /** Author / pembuat stiker. */
  readonly author: string;
  /** Package / pack name. */
  readonly packageName: string;
  /** Package id. */
  readonly packageId: string;
  /** Foto sumber (URL, filename, message id, atau hash). */
  readonly photo?: string;
  /** Emoji tags. */
  readonly emojis?: readonly string[];
  readonly androidAppStoreLink?: string;
  readonly iosAppStoreLink?: string;
  /** Extra metadata keys (merged into EXIF JSON). */
  readonly extra?: Readonly<Record<string, unknown>>;
}

/** Keys in the JSON payload of a WebP EXIF `0x5741` ("WA") tag. */
export type StickerExifJson = Readonly<Record<string, unknown>>;

const TIFF_HEADER = Buffer.from([
  73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 65, 87, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0,
]);

/** Build the full EXIF JSON for a sticker (standard + per-sticker keys). */
export function toStickerExifJson(meta: StickerMetadata): StickerExifJson {
  const json: Record<string, unknown> = {
    // --- standard WhatsApp sticker keys ---
    'sticker-pack-id': meta.packageId,
    'sticker-pack-name': meta.packageName,
    'sticker-pack-publisher': meta.author,
    emojis: [...(meta.emojis ?? [])],
    // --- per-sticker identifier / name / photo / package ---
    'sticker-id': meta.id,
    'sticker-name': meta.name,
    'sticker-package': meta.packageName,
    'sticker-package-id': meta.packageId,
    'sticker-author': meta.author,
    author: meta.author,
    package: meta.packageName,
    'package-id': meta.packageId,
    // --- aliases (some readers expect plain keys) ---
    id: meta.id,
    name: meta.name,
    photo: meta.photo ?? null,
    'sticker-photo': meta.photo ?? null,
  };

  if (meta.androidAppStoreLink !== undefined) {
    json['android-app-store-link'] = meta.androidAppStoreLink;
  }
  if (meta.iosAppStoreLink !== undefined) {
    json['ios-app-store-link'] = meta.iosAppStoreLink;
  }
  if (meta.extra !== undefined) {
    for (const [key, value] of Object.entries(meta.extra)) {
      json[key] = value;
    }
  }

  return json;
}

/** Raw EXIF bytes for a WebP sticker: TIFF header + UTF-8 JSON. */
export function buildWhatsAppExif(meta: StickerMetadata): Buffer {
  const json = Buffer.from(JSON.stringify(toStickerExifJson(meta)), 'utf8');
  const header = Buffer.from(TIFF_HEADER);
  header.writeUInt32LE(json.length, 14);
  return Buffer.concat([header, json]);
}
