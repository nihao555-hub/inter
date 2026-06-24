const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const { WhatsAppBridge } = require('./lib/whatsapp');
const { ChatwootClient } = require('./lib/chatwoot');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configuration
const CONFIG = {
  port: process.env.PORT || 4000,
  chatwoot: {
    baseUrl: process.env.CHATWOOT_URL || 'http://localhost:3000',
    apiToken: process.env.CHATWOOT_API_TOKEN || 'NpW5mS1UAxCBma3RfyTVMqcg',
    accountId: process.env.CHATWOOT_ACCOUNT_ID || '2',
    inboxId: process.env.CHATWOOT_INBOX_ID || '1',
  }
};

const chatwoot = new ChatwootClient(CONFIG.chatwoot);
let bridge = null;

// Socket.IO for real-time QR code updates
io.on('connection', (socket) => {
  console.log('[Socket] Client connected:', socket.id);
  
  if (bridge && bridge.isConnected()) {
    socket.emit('status', { connected: true, user: bridge.getUser() });
  }
  
  socket.on('disconnect', () => {
    console.log('[Socket] Client disconnected:', socket.id);
  });
});

// API Routes

// Get connection status
app.get('/api/status', (req, res) => {
  if (bridge && bridge.isConnected()) {
    res.json({ connected: true, user: bridge.getUser() });
  } else {
    res.json({ connected: false });
  }
});

// Start WhatsApp connection (generates QR code)
app.post('/api/connect', async (req, res) => {
  try {
    if (bridge && bridge.isConnected()) {
      return res.json({ success: true, message: 'Already connected', user: bridge.getUser() });
    }

    bridge = new WhatsAppBridge({
      onQR: (qr) => {
        io.emit('qr', qr);
      },
      onConnected: (user) => {
        console.log('[WhatsApp] Connected as:', user);
        io.emit('status', { connected: true, user });
      },
      onDisconnected: (reason) => {
        console.log('[WhatsApp] Disconnected:', reason);
        io.emit('status', { connected: false, reason });
      },
      onMessage: async (msg) => {
        try {
          await chatwoot.forwardMessage(msg);
        } catch (err) {
          console.error('[Chatwoot] Failed to forward message:', err.message);
        }
      }
    });

    await bridge.connect();
    res.json({ success: true, message: 'Connecting... scan QR code' });
  } catch (err) {
    console.error('[Connect] Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Disconnect WhatsApp
app.post('/api/disconnect', async (req, res) => {
  try {
    if (bridge) {
      await bridge.disconnect();
      bridge = null;
    }
    res.json({ success: true, message: 'Disconnected' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Webhook from Chatwoot (when agent replies)
app.post('/webhook/chatwoot', async (req, res) => {
  try {
    const event = req.body;
    
    if (event.event === 'message_created' && event.message_type === 'outgoing' && !event.private) {
      const conversationId = event.conversation?.id;
      const content = event.content;
      const contactIdentifier = event.conversation?.contact_inbox?.source_id;
      
      if (contactIdentifier && content && bridge && bridge.isConnected()) {
        console.log(`[Webhook] Sending reply to ${contactIdentifier}: ${content.substring(0, 50)}...`);
        await bridge.sendMessage(contactIdentifier, content);
      }
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[Webhook] Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get chat list from WhatsApp
app.get('/api/chats', async (req, res) => {
  try {
    if (!bridge || !bridge.isConnected()) {
      return res.status(400).json({ error: 'Not connected' });
    }
    const chats = await bridge.getChats();
    res.json({ chats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

server.listen(CONFIG.port, () => {
  console.log(`\n=== WhatsApp-Chatwoot Bridge ===`);
  console.log(`Bridge UI: http://localhost:${CONFIG.port}`);
  console.log(`Chatwoot:  ${CONFIG.chatwoot.baseUrl}`);
  console.log(`================================\n`);
});
