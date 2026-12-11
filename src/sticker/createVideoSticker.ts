import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { toStickerExifJson, type StickerMetadata } from './metadata.js';
import type { WebpSticker } from './createSticker.js';

const execFileAsync = promisify(execFile);

/**
 * Video sticker with audio (WhatsApp video stickers on newer versions).
 *
 * Unlike animated WebP, a video sticker is a 512x512 WebM (VP9/VP8 + Opus)
 * up to ~10s. NOTE: WebM has no WebP-style EXIF `WA` tag, so complete metadata
 * is returned in `metadata` / `exif` for sending/bookkeeping but cannot be
 * embedded inside the `.webm` the way it is in a `.webp`. Verified locally
 * with ffprobe; NOT verified against a live WhatsApp session.
 */
export interface VideoSticker {
  readonly kind: 'webm';
  readonly buffer: Buffer;
  readonly mimetype: 'video/webm';
  readonly isAnimated: true;
  readonly width: number;
  readonly height: number;
  readonly metadata: StickerMetadata;
  readonly exif: Readonly<Record<string, unknown>>;
  /** Whether the source had an audio stream to keep. */
  readonly hasAudio: boolean;
}

/** A sticker to send: animated WebP (complete EXIF) or WebM video sticker. */
export type StickerOutput = WebpSticker | VideoSticker;

const SCALE =
  'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p';

function ffmpegPath(): string {
  return process.env.FFMPEG_PATH ?? 'ffmpeg';
}

function tempBase(): string {
  return process.env.TMPDIR ?? (process.platform === 'win32' ? tmpdir() : '/tmp/opencode');
}

export async function createVideoSticker(input: Buffer, meta: StickerMetadata): Promise<VideoSticker> {
  const base = tempBase();
  await mkdir(base, { recursive: true });
  const dir = await mkdtemp(join(base, 'sticker-'));
  const inputPath = join(dir, 'input.bin');
  const outputPath = join(dir, 'sticker.webm');

  try {
    await writeFile(inputPath, input);

    const args = [
      '-y',
      '-i', inputPath,
      '-t', '10',
      '-map', '0:v:0',
      '-map', '0:a?',
      '-vf', SCALE,
      '-c:v', 'libvpx-vp9',
      '-pix_fmt', 'yuv420p',
      '-b:v', '300k',
      '-crf', '32',
      '-deadline', 'good',
      '-cpu-used', '4',
      '-c:a', 'libopus',
      '-b:a', '96k',
      outputPath,
    ];

    try {
      await execFileAsync(ffmpegPath(), args, { maxBuffer: 10 * 1024 * 1024 });
    } catch {
      // Fallback to VP8 if VP9 isn't available in this ffmpeg build.
      const vp8 = args.map((a) => (a === 'libvpx-vp9' ? 'libvpx' : a));
      await execFileAsync(ffmpegPath(), vp8, { maxBuffer: 10 * 1024 * 1024 });
    }

    const buffer = await readFile(outputPath);
    const hasAudio = await webmHasAudio(outputPath);

    return {
      kind: 'webm',
      buffer,
      mimetype: 'video/webm',
      isAnimated: true,
      width: 512,
      height: 512,
      metadata: meta,
      exif: toStickerExifJson(meta),
      hasAudio,
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function webmHasAudio(path: string): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error',
      '-select_streams', 'a',
      '-show_entries', 'stream=codec_type',
      '-of', 'csv=p=0',
      path,
    ]);
    return stdout.trim().length > 0;
  } catch {
    return false;
  }
}
