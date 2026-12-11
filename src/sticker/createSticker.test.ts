import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractMetadata } from 'wa-sticker-formatter';
import { createSticker } from './createSticker.js';
import { buildWhatsAppExif, toStickerExifJson, type StickerMetadata } from './metadata.js';

const meta: StickerMetadata = {
  id: 'sticker-123',
  name: 'kucing',
  author: 'me',
  packageName: 'my-pack',
  packageId: 'pack-1',
  photo: 'sha256:abc',
  emojis: ['😺'],
};

// 1x1 transparent PNG.
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

test('toStickerExifJson emits standard + per-sticker keys', () => {
  const json = toStickerExifJson(meta);
  assert.equal(json['sticker-pack-id'], 'pack-1');
  assert.equal(json['sticker-pack-name'], 'my-pack');
  assert.equal(json['sticker-pack-publisher'], 'me');
  assert.equal(json['sticker-id'], 'sticker-123');
  assert.equal(json['sticker-name'], 'kucing');
  assert.equal(json['sticker-photo'], 'sha256:abc');
  assert.equal(json['sticker-package'], 'my-pack');
  assert.equal(json['author'], 'me');
  assert.deepEqual(json['emojis'], ['😺']);
});

test('buildWhatsAppExif produces TIFF + JSON', () => {
  const exif = buildWhatsAppExif(meta);
  assert.equal(exif.toString('latin1', 0, 4), 'II*\0');
  const json = JSON.parse(exif.toString('utf8', 22)) as Record<string, unknown>;
  assert.equal(json['sticker-id'], 'sticker-123');
  assert.equal(exif.readUInt32LE(14), exif.length - 22);
});

test('createSticker embeds complete metadata in WebP EXIF', async () => {
  const sticker = await createSticker(PNG_1PX, meta);
  assert.equal(sticker.mimetype, 'image/webp');
  assert.ok(sticker.buffer.length > 0);

  const read = await extractMetadata(sticker.buffer);
  assert.equal(read['sticker-pack-name'], 'my-pack');
  assert.equal(read['sticker-pack-publisher'], 'me');
  assert.equal(read['sticker-id'], 'sticker-123');
  assert.equal(read['sticker-name'], 'kucing');
  assert.equal(read['sticker-photo'], 'sha256:abc');
});
