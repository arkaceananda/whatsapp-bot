import { randomUUID } from 'node:crypto';
import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestWaWebVersion,
  Browsers,
  getContentType,
  useMultiFileAuthState,
  type WAMessage,
  type WASocket,
  proto,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcodeTerminal from 'qrcode-terminal';
import { createSticker, sourceHash, type StickerMetadata } from './sticker/index.js';
import { createVideoSticker } from './sticker/createVideoSticker.js';
import { sendSticker } from './sticker/sendSticker.js';

const COMMANDS = new Set(['stiker', 'sticker', '/stiker', '/sticker']);

function env(name: string, fallback: string): string {
  const value = process.env[name];
  return value !== undefined && value !== '' ? value : fallback;
}

function isBoomLike(error: unknown): error is { output?: { statusCode?: number } } {
  return typeof error === 'object' && error !== null && 'output' in error;
}

function messageText(content: proto.IMessage): string {
  return (
    content.conversation ??
    content.extendedTextMessage?.text ??
    content.imageMessage?.caption ??
    content.videoMessage?.caption ??
    ''
  );
}

async function start(): Promise<void> {
  const logger = pino({ level: env('LOG_LEVEL', 'warn') });
  const authDir = env('AUTH_DIR', 'auth');

  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const { version } = await fetchLatestWaWebVersion();

  const sock: WASocket = makeWASocket({ auth: state, version, logger, browser: Browsers.ubuntu('Chrome') });
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('Scan QR ini dengan WhatsApp > Perangkat Tertaut:');
      qrcodeTerminal.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const statusCode = isBoomLike(lastDisconnect?.error)
        ? lastDisconnect?.error.output?.statusCode
        : undefined;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      if (!loggedOut) {
        void start();
      } else {
        console.log('Logged out. Hapus folder auth/ lalu jalankan lagi.');
      }
    } else if (connection === 'open') {
      console.log('Terhubung ke WhatsApp.');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      try {
        await handleMessage(sock, msg);
      } catch (error) {
        logger.error({ err: error }, 'gagal memproses pesan');
      }
    }
  });
}

async function handleMessage(sock: WASocket, msg: WAMessage): Promise<void> {
  if (msg.key.fromMe) return;
  const remoteJid = msg.key.remoteJid;
  const content = msg.message;
  if (remoteJid === null || remoteJid === undefined || content === null || content === undefined) return;

  const raw = messageText(content).trim();
  const [first = '', ...rest] = raw.split(/\s+/);
  if (!COMMANDS.has(first.toLowerCase())) return;

  const quoted = content.extendedTextMessage?.contextInfo?.quotedMessage;
  const mediaContent = quoted ?? content;
  const kind = getContentType(mediaContent);
  if (kind !== 'imageMessage' && kind !== 'videoMessage') {
    await sock.sendMessage(
      remoteJid,
      { text: 'Reply ke foto atau video, atau kirim foto/video dengan caption "stiker".' },
      { quoted: msg },
    );
    return;
  }

  const target: WAMessage = quoted ? { key: msg.key, message: quoted } : msg;
  const media = await downloadMediaMessage(target, 'buffer', {});
  const isVideo = kind === 'videoMessage';
  const name = rest.join(' ').trim() || env('STICKER_NAME', 'sticker');

  const meta: StickerMetadata = {
    id: randomUUID(),
    name,
    author: env('STICKER_AUTHOR', 'whatsapp-bot'),
    packageName: env('STICKER_PACKAGE_NAME', 'whatsapp-bot'),
    packageId: env('STICKER_PACKAGE_ID', 'whatsapp-bot'),
    photo: sourceHash(media),
    emojis: [],
  };

  const output = isVideo ? await createVideoSticker(media, meta) : await createSticker(media, meta);
  await sendSticker(sock, remoteJid, output, msg);
}

await start();
