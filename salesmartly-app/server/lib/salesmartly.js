const crypto = require('crypto');
const axios = require('axios');

const BASE_URL = 'https://developer.salesmartly.com';

// Channel ID to name mapping
const CHANNEL_MAP = {
  1: { en: 'FB Messenger', zh: 'Facebook 私信', icon: '💬' },
  2: { en: 'Plugin', zh: '聊天插件', icon: '🔌' },
  3: { en: 'Email', zh: '邮件', icon: '📧' },
  4: { en: 'Telegram', zh: 'Telegram 私聊', icon: '✈️' },
  5: { en: 'Instagram', zh: 'Instagram 私信', icon: '📷' },
  6: { en: 'LINE', zh: 'LINE 私聊', icon: '🟢' },
  7: { en: 'WhatsApp API', zh: 'WhatsApp Business', icon: '📱' },
  8: { en: 'FB Comment', zh: 'Facebook 评论', icon: '💭' },
  9: { en: 'Third Party', zh: '第三方渠道', icon: '🔗' },
  10: { en: 'Slack', zh: 'Slack', icon: '💼' },
  11: { en: 'WeChat', zh: '微信客服', icon: '🟩' },
  12: { en: 'WhatsApp App', zh: 'WhatsApp 个人号', icon: '📲' },
  13: { en: 'IG Comment', zh: 'Instagram 评论', icon: '💬' },
  14: { en: 'WeCom', zh: '企业微信', icon: '🏢' },
  15: { en: 'Telegram App', zh: 'Telegram 应用', icon: '🤖' },
  16: { en: 'TikTok App', zh: 'TikTok 私信', icon: '🎵' },
  17: { en: 'TikTok Comment', zh: 'TikTok 评论', icon: '💬' },
  18: { en: 'VKontakte', zh: 'VK 社交', icon: '🔵' },
  19: { en: 'Zalo App', zh: 'Zalo 个号', icon: '💙' },
  20: { en: 'TikTok Business', zh: 'TikTok Business', icon: '🎬' },
  21: { en: 'TikTok Biz Comment', zh: 'TikTok Business 评论', icon: '💬' },
  22: { en: 'YouTube', zh: 'YouTube', icon: '▶️' },
};

/**
 * Generate the external-sign header value.
 * Algorithm: sort query param keys alphabetically, build string as:
 *   token&key1=value1&key2=value2...
 * then MD5 hash (32-char lowercase hex).
 */
function generateSign(token, params) {
  const sortedKeys = Object.keys(params).sort();
  const parts = sortedKeys.map((k) => `${k}=${params[k]}`);
  const raw = token + '&' + parts.join('&');
  return crypto.createHash('md5').update(raw).digest('hex');
}

/**
 * Create a configured client for a given token + projectId.
 */
function createClient(token, projectId) {
  async function request(method, path, queryParams = {}, bodyParams = {}) {
    const allQueryParams = { ...queryParams, project_id: projectId };
    // For sign computation, include both query and body params
    const signParams = { ...allQueryParams, ...bodyParams };
    const sign = generateSign(token, signParams);

    const config = {
      method,
      url: `${BASE_URL}${path}`,
      headers: {
        'external-sign': sign,
      },
      params: method === 'GET' ? allQueryParams : undefined,
    };

    if (method === 'POST') {
      // Use form-data style (url-encoded) as the API expects multipart/form-data
      const formData = new URLSearchParams();
      for (const [k, v] of Object.entries({ ...allQueryParams, ...bodyParams })) {
        formData.append(k, v);
      }
      config.data = formData.toString();
      config.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }

    const resp = await axios(config);
    return resp.data;
  }

  return {
    // ==================== Customer Management ====================
    async getContactList(params = {}) {
      const defaults = { page: '1', page_size: '20' };
      const now = Math.floor(Date.now() / 1000);
      const thirtyDaysAgo = now - 30 * 24 * 3600;
      if (!params.updated_time) {
        params.updated_time = JSON.stringify({ start: thirtyDaysAgo, end: now });
      }
      return request('GET', '/api/v2/get-contact-list', { ...defaults, ...params });
    },

    async addContact(params) {
      return request('POST', '/api/v2/add-contact', {}, params);
    },

    async updateContact(params) {
      return request('POST', '/api/v2/update-user-info', {}, params);
    },

    async batchUpdateLabel(params) {
      return request('POST', '/api/v2/batch-update-label', {}, params);
    },

    async addContactOrder(params) {
      return request('POST', '/api/v2/add-contact-order', {}, params);
    },

    async batchAssignContact(params) {
      return request('POST', '/api/v2/batch-assign-contact', {}, params);
    },

    async getLabelList(params = {}) {
      return request('GET', '/api/v2/get-label-list', { page: '1', page_size: '20', ...params });
    },

    async getCustomFieldList(params = {}) {
      return request('GET', '/api/v2/get-custom-field-list', { page: '1', page_size: '20', ...params });
    },

    // ==================== Team Management ====================
    async getMemberList(params = {}) {
      return request('GET', '/api/v2/get-member-list', { page: '1', page_size: '20', ...params });
    },

    // ==================== Session Management ====================
    async getMessageList(params = {}) {
      return request('GET', '/api/v2/get-message-list', { page: '1', page_size: '20', ...params });
    },

    async getAllMessageList(params = {}) {
      return request('GET', '/api/v2/get-all-message-list', { page: '1', page_size: '20', ...params });
    },

    async assignChatUser(params) {
      return request('POST', '/api/v2/assign-chat-user', {}, params);
    },

    async endSession(params) {
      return request('POST', '/api/v2/end-session', {}, params);
    },

    async batchReply(params) {
      return request('POST', '/api/v2/batch-reply', {}, params);
    },

    async getSessionList(params = {}) {
      return request('GET', '/api/v2/get-session-list', { page: '1', page_size: '20', ...params });
    },

    async getSessionLabelList(params = {}) {
      return request('GET', '/api/v2/get-session-label-list', { page: '1', page_size: '20', ...params });
    },

    async updateSessionLabel(params) {
      return request('POST', '/api/v2/update-session-label', {}, params);
    },

    // ==================== Marketing Management ====================
    async getLinkList(params = {}) {
      return request('GET', '/api/v2/get-link-list', { page: '1', page_size: '20', ...params });
    },

    async getLinkRecordList(params = {}) {
      return request('GET', '/api/v2/get-link-record-list', { page: '1', page_size: '20', ...params });
    },

    // ==================== Integration - WhatsApp App ====================
    async getWhatsAppAppList(params = {}) {
      return request('GET', '/api/v2/get-individual-whatsapp-list', { page: '1', page_size: '20', ...params });
    },

    async startWhatsAppApp(params) {
      return request('GET', '/api/v2/start-individual-whatsapp-app', params);
    },

    async addWhatsAppDevice(params) {
      return request('POST', '/api/v2/purchase-individual-whatsapp-app', {}, params);
    },

    async setWhatsAppProxy(params) {
      return request('POST', '/api/v2/set-individual-whatsapp-app-proxy', {}, params);
    },

    async removeWhatsAppDevice(params) {
      return request('POST', '/api/v2/remove-individual-whatsapp-app', {}, params);
    },

    // ==================== Integration - WhatsApp API ====================
    async getWhatsAppApiList(params = {}) {
      return request('GET', '/api/v2/get-whatsapp-api-list', { page: '1', page_size: '20', ...params });
    },

    // ==================== Integration - Messenger ====================
    async getMessengerList(params = {}) {
      return request('GET', '/api/v2/get-messenger-list', { page: '1', page_size: '20', ...params });
    },

    // ==================== Reports ====================
    async getOnlineDurationReport(params = {}) {
      return request('GET', '/api/v2/get-online-duration-report', params);
    },

    async getBigReport(params = {}) {
      return request('GET', '/api/v2/get-big-report', params);
    },

    async getCustomerAnalysisReport(params = {}) {
      return request('GET', '/api/v2/get-customer-analysis-report', params);
    },
  };
}

module.exports = { createClient, generateSign, CHANNEL_MAP, BASE_URL };
