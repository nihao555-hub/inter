const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } = require('@whiskeysockets/baileys');
const pino = require('pino');
const path = require('path');
const fs = require('fs');

const AUTH_DIR = path.join(__dirname, '..', 'auth_data');

class WhatsAppBridge {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.sock = null;
    this.user = null;
    this.connected = false;
  }

  isConnected() {
    return this.connected;
  }

  getUser() {
    return this.user;
  }

  async connect() {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    const logger = pino({ level: 'silent' });

    this.sock = makeWASocket({
      version,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger),
      },
      printQRInTerminal: true,
      logger,
      browser: ['WhatsApp Bridge', 'Chrome', '120.0'],
      generateHighQualityLinkPreview: false,
    });

    // Handle connection updates
    this.sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        console.log('[WhatsApp] QR Code received');
        this.callbacks.onQR(qr);
      }

      if (connection === 'close') {
        this.connected = false;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        
        console.log(`[WhatsApp] Connection closed. Status: ${statusCode}, Reconnect: ${shouldReconnect}`);
        
        if (shouldReconnect) {
          setTimeout(() => this.connect(), 3000);
        } else {
          this.callbacks.onDisconnected('Logged out');
          // Clean auth data on logout
          if (fs.existsSync(AUTH_DIR)) {
            fs.rmSync(AUTH_DIR, { recursive: true, force: true });
          }
        }
      }

      if (connection === 'open') {
        this.connected = true;
        this.user = {
          id: this.sock.user?.id,
          name: this.sock.user?.name,
        };
        this.callbacks.onConnected(this.user);
      }
    });

    // Save credentials
    this.sock.ev.on('creds.update', saveCreds);

    // Handle incoming messages
    this.sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;

      for (const msg of messages) {
        // Skip status broadcasts and own messages
        if (msg.key.remoteJid === 'status@broadcast') continue;
        if (msg.key.fromMe) continue;

        const parsed = this.parseMessage(msg);
        if (parsed) {
          console.log(`[WhatsApp] Message from ${parsed.senderName} (${parsed.senderId}): ${parsed.text?.substring(0, 50) || '[media]'}`);
          this.callbacks.onMessage(parsed);
        }
      }
    });
  }

  parseMessage(msg) {
    const remoteJid = msg.key.remoteJid;
    const isGroup = remoteJid.endsWith('@g.us');
    const senderId = isGroup ? msg.key.participant : remoteJid;
    const senderName = msg.pushName || senderId.split('@')[0];
    
    let text = null;
    let mediaType = null;
    let mediaUrl = null;

    if (msg.message?.conversation) {
      text = msg.message.conversation;
    } else if (msg.message?.extendedTextMessage?.text) {
      text = msg.message.extendedTextMessage.text;
    } else if (msg.message?.imageMessage) {
      text = msg.message.imageMessage.caption || '[Image]';
      mediaType = 'image';
    } else if (msg.message?.videoMessage) {
      text = msg.message.videoMessage.caption || '[Video]';
      mediaType = 'video';
    } else if (msg.message?.audioMessage) {
      text = '[Voice Message]';
      mediaType = 'audio';
    } else if (msg.message?.documentMessage) {
      text = msg.message.documentMessage.fileName || '[Document]';
      mediaType = 'document';
    } else if (msg.message?.stickerMessage) {
      text = '[Sticker]';
      mediaType = 'sticker';
    } else if (msg.message?.contactMessage) {
      text = `[Contact: ${msg.message.contactMessage.displayName}]`;
    } else if (msg.message?.locationMessage) {
      text = `[Location: ${msg.message.locationMessage.degreesLatitude}, ${msg.message.locationMessage.degreesLongitude}]`;
    } else {
      return null;
    }

    return {
      id: msg.key.id,
      senderId: senderId,
      senderPhone: senderId.split('@')[0],
      senderName: senderName,
      remoteJid: remoteJid,
      isGroup: isGroup,
      text: text,
      mediaType: mediaType,
      timestamp: msg.messageTimestamp,
    };
  }

  async sendMessage(jid, text) {
    if (!this.sock || !this.connected) {
      throw new Error('Not connected to WhatsApp');
    }

    // Ensure JID format
    if (!jid.includes('@')) {
      jid = jid + '@s.whatsapp.net';
    }

    await this.sock.sendMessage(jid, { text });
    console.log(`[WhatsApp] Sent message to ${jid}: ${text.substring(0, 50)}...`);
  }

  async getChats() {
    if (!this.sock || !this.connected) {
      return [];
    }
    // Baileys doesn't store chats persistently by default
    // Return empty - chats will appear as messages come in
    return [];
  }

  async disconnect() {
    if (this.sock) {
      await this.sock.logout();
      this.sock = null;
      this.connected = false;
      this.user = null;
    }
  }
}

module.exports = { WhatsAppBridge };
