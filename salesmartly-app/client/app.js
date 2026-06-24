// ==================== State ====================
let config = { token: '', projectId: '' };

const CHANNEL_MAP = {
  1: { en: 'FB Messenger', zh: 'Facebook 私信', icon: '\uD83D\uDCAC' },
  2: { en: 'Plugin', zh: '聊天插件', icon: '\uD83D\uDD0C' },
  3: { en: 'Email', zh: '邮件', icon: '\uD83D\uDCE7' },
  4: { en: 'Telegram', zh: 'Telegram 私聊', icon: '\u2708\uFE0F' },
  5: { en: 'Instagram', zh: 'Instagram 私信', icon: '\uD83D\uDCF7' },
  6: { en: 'LINE', zh: 'LINE 私聊', icon: '\uD83D\uDFE2' },
  7: { en: 'WhatsApp API', zh: 'WhatsApp Business', icon: '\uD83D\uDCF1' },
  8: { en: 'FB Comment', zh: 'Facebook 评论', icon: '\uD83D\uDCAD' },
  9: { en: 'Third Party', zh: '第三方渠道', icon: '\uD83D\uDD17' },
  10: { en: 'Slack', zh: 'Slack', icon: '\uD83D\uDCBC' },
  11: { en: 'WeChat', zh: '微信客服', icon: '\uD83D\uDFE9' },
  12: { en: 'WhatsApp App', zh: 'WhatsApp 个人号', icon: '\uD83D\uDCF2' },
  13: { en: 'IG Comment', zh: 'Instagram 评论', icon: '\uD83D\uDCAC' },
  14: { en: 'WeCom', zh: '企业微信', icon: '\uD83C\uDFE2' },
  15: { en: 'Telegram App', zh: 'Telegram 应用', icon: '\uD83E\uDD16' },
  16: { en: 'TikTok App', zh: 'TikTok 私信', icon: '\uD83C\uDFB5' },
  17: { en: 'TikTok Comment', zh: 'TikTok 评论', icon: '\uD83D\uDCAC' },
  18: { en: 'VKontakte', zh: 'VK 社交', icon: '\uD83D\uDD35' },
  19: { en: 'Zalo App', zh: 'Zalo 个号', icon: '\uD83D\uDC99' },
  20: { en: 'TikTok Business', zh: 'TikTok Business', icon: '\uD83C\uDFAC' },
  21: { en: 'TikTok Biz Comment', zh: 'TikTok Business 评论', icon: '\uD83D\uDCAC' },
  22: { en: 'YouTube', zh: 'YouTube', icon: '\u25B6\uFE0F' },
};

// ==================== API Helper ====================
async function apiCall(path, options = {}) {
  const headers = {
    'X-SM-Token': config.token,
    'X-SM-Project': config.projectId,
    ...(options.headers || {}),
  };
  const url = '/api' + path;
  const resp = await fetch(url, { ...options, headers });
  return resp.json();
}

// ==================== Connection ====================
function connect() {
  const token = document.getElementById('token').value.trim();
  const projectId = document.getElementById('project-id').value.trim();
  const errorEl = document.getElementById('connect-error');

  if (!token || !projectId) {
    errorEl.textContent = '请填写 Token 和 Project ID';
    errorEl.classList.remove('hidden');
    return;
  }

  config.token = token;
  config.projectId = projectId;

  // Save to localStorage for convenience
  localStorage.setItem('sm_token', token);
  localStorage.setItem('sm_project', projectId);

  errorEl.classList.add('hidden');
  document.getElementById('config-panel').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  document.getElementById('project-display').textContent = 'Project: ' + projectId;

  renderChannels();
}

function disconnect() {
  config = { token: '', projectId: '' };
  localStorage.removeItem('sm_token');
  localStorage.removeItem('sm_project');
  document.getElementById('config-panel').classList.remove('hidden');
  document.getElementById('dashboard').classList.add('hidden');
}

// Auto-connect if saved
window.addEventListener('DOMContentLoaded', () => {
  const saved_token = localStorage.getItem('sm_token');
  const saved_project = localStorage.getItem('sm_project');
  if (saved_token && saved_project) {
    document.getElementById('token').value = saved_token;
    document.getElementById('project-id').value = saved_project;
    connect();
  }
});

// ==================== Tab Switching ====================
function switchTab(tab) {
  document.querySelectorAll('.nav-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  document.querySelectorAll('.tab-content').forEach((el) => {
    el.classList.toggle('hidden', el.id !== 'tab-' + tab);
    el.classList.toggle('active', el.id === 'tab-' + tab);
  });
}

// ==================== Channels ====================
function renderChannels() {
  const grid = document.getElementById('channel-grid');
  grid.innerHTML = '';
  for (const [id, ch] of Object.entries(CHANNEL_MAP)) {
    const card = document.createElement('div');
    card.className = 'channel-card';
    card.innerHTML = `
      <div class="channel-icon">${ch.icon}</div>
      <div class="channel-info">
        <div class="channel-name">${ch.en}</div>
        <div class="channel-desc">${ch.zh}</div>
        <div class="channel-id">Channel ID: ${id}</div>
      </div>
    `;
    grid.appendChild(card);
  }
}

// ==================== WhatsApp App Devices ====================
async function loadWhatsAppDevices() {
  const container = document.getElementById('whatsapp-devices');
  container.innerHTML = '<p class="placeholder"><span class="loading"></span> 加载中...</p>';

  const result = await apiCall('/whatsapp/devices');
  if (result.code !== 0) {
    container.innerHTML = `<p class="placeholder" style="color:#ea4335">错误: ${result.msg || JSON.stringify(result)}</p>`;
    return;
  }

  const list = result.data?.list || [];
  if (list.length === 0) {
    container.innerHTML = '<p class="placeholder">暂无设备，请点击"新增设备"添加</p>';
    return;
  }

  const statusMap = {
    0: '<span class="status-badge status-disconnected">未连接</span>',
    1: '<span class="status-badge status-connected">已连接</span>',
    2: '<span class="status-badge status-invalid">无效</span>',
  };

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>名称</th>
          <th>手机号</th>
          <th>状态</th>
          <th>创建时间</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((d) => `
          <tr>
            <td>${d.id}</td>
            <td>${d.name || '-'}</td>
            <td>${d.phone_number || '-'}</td>
            <td>${statusMap[d.status] || d.status}</td>
            <td>${formatTime(d.created_time)}</td>
            <td>
              <button class="btn btn-outline btn-sm" onclick="getQRCode(${d.id})">扫码登录</button>
              <button class="btn btn-danger btn-sm" onclick="removeDevice(${d.id})">删除</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function getQRCode(deviceId) {
  const modal = document.getElementById('qr-modal');
  const body = document.getElementById('qr-body');
  modal.classList.remove('hidden');
  body.innerHTML = '<p><span class="loading"></span> 正在获取二维码...</p>';

  const result = await apiCall(`/whatsapp/qrcode?id=${deviceId}`);
  if (result.code !== 0) {
    body.innerHTML = `<p style="color:#ea4335">错误: ${result.msg || '获取失败'}</p>
      <p style="font-size:12px;color:#888;margin-top:8px">提示: 设备可能已连接或状态无效</p>`;
    return;
  }

  if (result.data?.client_connect) {
    body.innerHTML = '<p style="color:#34a853">设备已连接，无需扫码</p>';
    return;
  }

  if (result.data?.qr_image) {
    body.innerHTML = `
      <p>请使用 WhatsApp 扫描以下二维码：</p>
      <img src="${result.data.qr_image}" alt="QR Code">
      <p style="font-size:12px;color:#888;margin-top:8px">
        打开 WhatsApp > 设置 > 关联设备 > 关联新设备
      </p>
    `;
  } else if (result.data?.info?.code) {
    body.innerHTML = `
      <p>QR Code 数据：</p>
      <code style="word-break:break-all;font-size:12px">${result.data.info.code}</code>
    `;
  } else {
    body.innerHTML = `<p>响应数据：</p><pre style="font-size:12px;text-align:left">${JSON.stringify(result.data, null, 2)}</pre>`;
  }
}

function closeQRModal() {
  document.getElementById('qr-modal').classList.add('hidden');
}

function showAddDeviceDialog() {
  document.getElementById('add-device-modal').classList.remove('hidden');
  document.getElementById('add-device-result').classList.add('hidden');
}

function closeAddDeviceModal() {
  document.getElementById('add-device-modal').classList.add('hidden');
}

async function addWhatsAppDevice() {
  const country = document.getElementById('device-country').value;
  const resultEl = document.getElementById('add-device-result');
  resultEl.classList.remove('hidden');
  resultEl.innerHTML = '<span class="loading"></span> 正在创建...';

  const result = await apiCall('/whatsapp/devices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ country }),
  });

  if (result.code === 0) {
    resultEl.innerHTML = `<p style="color:#34a853">创建成功! 设备ID: ${result.data?.whatsapp_id}</p>`;
    loadWhatsAppDevices();
  } else {
    resultEl.innerHTML = `<p style="color:#ea4335">失败: ${result.msg || JSON.stringify(result)}</p>`;
  }
}

async function removeDevice(id) {
  if (!confirm('确认删除该设备？')) return;
  const result = await apiCall('/whatsapp/devices/remove', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: String(id) }),
  });
  if (result.code === 0) {
    alert('删除成功');
    loadWhatsAppDevices();
  } else {
    alert('删除失败: ' + (result.msg || JSON.stringify(result)));
  }
}

// ==================== WhatsApp API List ====================
async function loadWhatsAppApiList() {
  const container = document.getElementById('whatsapp-api-list');
  container.innerHTML = '<p class="placeholder"><span class="loading"></span> 加载中...</p>';

  const result = await apiCall('/whatsapp-api/list');
  if (result.code !== 0) {
    container.innerHTML = `<p class="placeholder" style="color:#ea4335">错误: ${result.msg || JSON.stringify(result)}</p>`;
    return;
  }

  const list = result.data?.list || [];
  if (list.length === 0) {
    container.innerHTML = '<p class="placeholder">暂无 WhatsApp API 账号</p>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>名称</th>
          <th>手机号</th>
          <th>WABA</th>
          <th>状态</th>
          <th>质量</th>
          <th>消息限制</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((d) => `
          <tr>
            <td>${d.id}</td>
            <td>${d.channel_name || '-'}</td>
            <td>${d.phone_number || '-'}</td>
            <td>${d.waba_name || '-'}</td>
            <td>${d.enable_status === 1 ? '<span class="status-badge status-connected">启用</span>' : '<span class="status-badge status-disconnected">停用</span>'}</td>
            <td>${d.quality_rating || '-'}</td>
            <td>${d.message_limit || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ==================== Messenger List ====================
async function loadMessengerList() {
  const container = document.getElementById('messenger-list');
  container.innerHTML = '<p class="placeholder"><span class="loading"></span> 加载中...</p>';

  const result = await apiCall('/messenger/list');
  if (result.code !== 0) {
    container.innerHTML = `<p class="placeholder" style="color:#ea4335">错误: ${result.msg || JSON.stringify(result)}</p>`;
    return;
  }

  const list = result.data?.list || [];
  if (list.length === 0) {
    container.innerHTML = '<p class="placeholder">暂无 Messenger 主页</p>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>主页名称</th>
          <th>Page ID</th>
          <th>FB 账号</th>
          <th>状态</th>
          <th>授权状态</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((d) => `
          <tr>
            <td>${d.id}</td>
            <td>${d.page_name || '-'}</td>
            <td>${d.page_id || '-'}</td>
            <td>${d.fb_name || '-'}</td>
            <td>${d.status === 1 ? '<span class="status-badge status-connected">已开启</span>' : '<span class="status-badge status-disconnected">未开启</span>'}</td>
            <td>${d.account_status === 3 ? '<span class="status-badge status-connected">有效</span>' : '<span class="status-badge status-invalid">无效</span>'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ==================== Contacts ====================
async function loadContacts() {
  const container = document.getElementById('contacts-list');
  container.innerHTML = '<p class="placeholder"><span class="loading"></span> 加载中...</p>';

  const result = await apiCall('/contacts');
  if (result.code !== 0) {
    container.innerHTML = `<p class="placeholder" style="color:#ea4335">错误: ${result.msg || JSON.stringify(result)}</p>`;
    return;
  }

  const list = result.data?.list || [];
  if (list.length === 0) {
    container.innerHTML = '<p class="placeholder">暂无客户数据</p>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>客户ID</th>
          <th>名称</th>
          <th>手机号</th>
          <th>邮箱</th>
          <th>渠道</th>
          <th>国家</th>
          <th>在线</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((c) => `
          <tr>
            <td style="font-size:11px">${c.chat_user_id || '-'}</td>
            <td>${c.name || c.remark_name || '-'}</td>
            <td>${c.phone || '-'}</td>
            <td>${c.email || '-'}</td>
            <td>${getChannelBadge(c.channel)}</td>
            <td>${c.country || '-'}</td>
            <td>${c.is_online === 1 ? '<span class="status-badge status-connected">在线</span>' : '<span class="status-badge status-disconnected">离线</span>'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ==================== Sessions ====================
async function loadSessions() {
  const container = document.getElementById('session-list');
  container.innerHTML = '<p class="placeholder"><span class="loading"></span> 加载中...</p>';

  const result = await apiCall('/sessions');
  if (result.code !== 0) {
    container.innerHTML = `<p class="placeholder" style="color:#ea4335">错误: ${result.msg || JSON.stringify(result)}</p>`;
    return;
  }

  const list = result.data?.list || [];
  if (list.length === 0) {
    container.innerHTML = '<p class="placeholder">暂无会话</p>';
    return;
  }

  container.innerHTML = list.map((s) => `
    <div class="session-item" onclick="loadChatMessages('${s.chat_user_id}', '${s.channel_id}', this)">
      <span class="session-time">${formatTime(s.updated_time || s.created_time)}</span>
      <div class="session-name">${s.name || s.remark_name || s.chat_user_id || '未知'}</div>
      <div class="session-channel">${getChannelBadge(s.channel)} ${s.phone || ''}</div>
    </div>
  `).join('');
}

async function loadChatMessages(chatUserId, channelId, el) {
  // Highlight selected session
  document.querySelectorAll('.session-item').forEach((e) => e.classList.remove('active'));
  if (el) el.classList.add('active');

  const chatArea = document.getElementById('chat-area');
  const header = document.getElementById('chat-header');
  const messages = document.getElementById('chat-messages');

  chatArea.classList.remove('hidden');
  header.textContent = '加载中...';
  messages.innerHTML = '<p class="placeholder"><span class="loading"></span></p>';

  const params = new URLSearchParams({ chat_user_id: chatUserId });
  if (channelId) params.set('channel_id', channelId);

  const result = await apiCall('/messages?' + params.toString());
  if (result.code !== 0) {
    header.textContent = '错误';
    messages.innerHTML = `<p style="color:#ea4335">${result.msg || JSON.stringify(result)}</p>`;
    return;
  }

  const list = result.data?.list || [];
  header.textContent = `聊天记录 (${list.length} 条)`;

  if (list.length === 0) {
    messages.innerHTML = '<p class="placeholder">暂无消息</p>';
    return;
  }

  messages.innerHTML = list.map((m) => {
    const isOutbound = m.send_type === 2;
    const cls = isOutbound ? 'msg-outbound' : 'msg-inbound';
    let content = m.content || '';
    // Try to parse content if it's JSON
    try {
      const parsed = JSON.parse(content);
      if (parsed.text) content = parsed.text;
      else if (parsed.body) content = parsed.body;
    } catch (e) {
      // keep as-is
    }
    return `
      <div class="msg-bubble ${cls}">
        ${escapeHtml(content)}
        <div class="msg-time">${formatTime(m.created_time)}</div>
      </div>
    `;
  }).join('');

  messages.scrollTop = messages.scrollHeight;
}

// ==================== Members ====================
async function loadMembers() {
  const container = document.getElementById('members-list');
  container.innerHTML = '<p class="placeholder"><span class="loading"></span> 加载中...</p>';

  const result = await apiCall('/members');
  if (result.code !== 0) {
    container.innerHTML = `<p class="placeholder" style="color:#ea4335">错误: ${result.msg || JSON.stringify(result)}</p>`;
    return;
  }

  const list = result.data?.list || [];
  if (list.length === 0) {
    container.innerHTML = '<p class="placeholder">暂无成员</p>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>名称</th>
          <th>邮箱</th>
          <th>角色</th>
          <th>状态</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((m) => `
          <tr>
            <td>${m.sys_user_id || m.id || '-'}</td>
            <td>${m.name || m.nickname || '-'}</td>
            <td>${m.email || '-'}</td>
            <td>${m.role_name || m.role || '-'}</td>
            <td>${m.status === 1 ? '<span class="status-badge status-connected">正常</span>' : '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ==================== Utilities ====================
function formatTime(ts) {
  if (!ts) return '-';
  const d = new Date(ts * 1000);
  return d.toLocaleString('zh-CN');
}

function getChannelBadge(channelId) {
  const ch = CHANNEL_MAP[channelId];
  if (!ch) return channelId || '-';
  return `<span title="${ch.zh}">${ch.icon} ${ch.en}</span>`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
