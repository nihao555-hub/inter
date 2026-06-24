const express = require('express');
const QRCode = require('qrcode');
const { createClient, CHANNEL_MAP } = require('../lib/salesmartly');

const router = express.Router();

// Middleware: extract token and project_id from request headers or query
function getClient(req) {
  const token = req.headers['x-sm-token'] || req.query._token || process.env.SALESMARTLY_TOKEN;
  const projectId = req.headers['x-sm-project'] || req.query._project_id || process.env.SALESMARTLY_PROJECT_ID;
  if (!token || !projectId) {
    return null;
  }
  return createClient(token, projectId);
}

function requireClient(req, res) {
  const client = getClient(req);
  if (!client) {
    res.status(400).json({ error: 'Missing token or project_id. Set X-SM-Token and X-SM-Project headers.' });
    return null;
  }
  return client;
}

// ==================== Meta ====================

// Get supported channel list
router.get('/channels', (req, res) => {
  res.json({ code: 0, data: CHANNEL_MAP });
});

// ==================== Customer Management ====================

router.get('/contacts', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getContactList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/contacts', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.addContact(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/contacts/update', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.updateContact(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/contacts/batch-label', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.batchUpdateLabel(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/contacts/batch-assign', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.batchAssignContact(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.get('/labels', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getLabelList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

// ==================== Team Management ====================

router.get('/members', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getMemberList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

// ==================== Session Management ====================

router.get('/sessions', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getSessionList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.get('/messages', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getMessageList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.get('/messages/all', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getAllMessageList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/sessions/assign', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.assignChatUser(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/sessions/end', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.endSession(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/sessions/batch-reply', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.batchReply(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

// ==================== Integration - WhatsApp App ====================

router.get('/whatsapp/devices', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getWhatsAppAppList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.get('/whatsapp/qrcode', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const { id } = req.query;
    if (!id) {
      return res.status(400).json({ error: 'Missing device id' });
    }
    const result = await client.startWhatsAppApp({ id });
    // If the API returns a QR code string, generate a QR image
    if (result.code === 0 && result.data?.info?.code) {
      const qrDataUrl = await QRCode.toDataURL(result.data.info.code);
      result.data.qr_image = qrDataUrl;
    }
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/whatsapp/devices', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.addWhatsAppDevice(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/whatsapp/proxy', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.setWhatsAppProxy(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.post('/whatsapp/devices/remove', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.removeWhatsAppDevice(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

// ==================== Integration - WhatsApp API ====================

router.get('/whatsapp-api/list', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getWhatsAppApiList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

// ==================== Integration - Messenger ====================

router.get('/messenger/list', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getMessengerList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

// ==================== Marketing ====================

router.get('/links', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getLinkList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.get('/links/records', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getLinkRecordList(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

// ==================== Reports ====================

router.get('/reports/online-duration', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getOnlineDurationReport(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.get('/reports/big', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getBigReport(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

router.get('/reports/customer-analysis', async (req, res) => {
  const client = requireClient(req, res);
  if (!client) return;
  try {
    const result = await client.getCustomerAnalysisReport(req.query);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message, detail: e.response?.data });
  }
});

module.exports = router;
