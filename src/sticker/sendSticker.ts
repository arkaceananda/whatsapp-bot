import type { WAMessage, WASocket } from '@whiskeysockets/baileys';
import type { StickerOutput } from './createVideoSticker.js';

/** Send a `StickerOutput` to a JID. */
export async function sendSticker(
  sock: WASocket,
  jid: string,
  output: StickerOutput,
  quoted?: WAMessage,
): Promise<void> {
  const content =
    output.kind === 'webp'
      ? {
          sticker: output.buffer,
          mimetype: output.mimetype,
          isAnimated: output.isAnimated,
          width: output.width,
          height: output.height,
        }
      : {
          sticker: output.buffer,
          mimetype: output.mimetype,
          isAnimated: output.isAnimated,
          width: output.width,
          height: output.height,
        };

  await sock.sendMessage(jid, content, quoted ? { quoted } : {});
}
