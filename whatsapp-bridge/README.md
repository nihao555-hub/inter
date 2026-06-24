# WhatsApp Bridge for Chatwoot

WhatsApp 个人号桥接服务，通过 Baileys 库连接 WhatsApp 个人号，将消息自动转发到 Chatwoot 客服工作台，实现双向收发。

## 架构

```
用户扫码 → WhatsApp(Baileys) → Bridge Server → Chatwoot API Channel → 销售人员回复
                                                                        ↓
                                     WhatsApp(Baileys) ← Bridge Server ← Chatwoot Webhook
```

## 功能

- WhatsApp 扫码登录（个人号）
- 消息自动转发到 Chatwoot（文本/图片/视频/语音/文件/联系人/位置）
- Chatwoot 回复自动发送到 WhatsApp
- 自动创建联系人和会话
- WebSocket 实时 QR 码推送
- 中文前端界面

## 安装

```bash
npm install
```

## 配置

环境变量（可选，有默认值）：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| PORT | 4000 | Bridge 服务端口 |
| CHATWOOT_URL | http://localhost:3000 | Chatwoot 地址 |
| CHATWOOT_API_TOKEN | - | Chatwoot 管理员 API Token |
| CHATWOOT_ACCOUNT_ID | 2 | Chatwoot 账户 ID |
| CHATWOOT_INBOX_ID | 1 | Chatwoot API Channel 收件箱 ID |

## 运行

```bash
npm start
# 访问 http://localhost:4000
```

## 使用流程

1. 启动服务，访问前端页面
2. 点击"开始连接 WhatsApp"
3. 用 WhatsApp 扫描二维码
4. 连接成功后，WhatsApp 收到的消息会自动出现在 Chatwoot 中
5. 销售人员在 Chatwoot 中回复，消息自动发到对方 WhatsApp
