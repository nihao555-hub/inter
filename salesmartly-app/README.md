# SaleSmartly API Dashboard

基于 SaleSmartly 开放 API 搭建的聚合客服管理面板，支持查看所有接入渠道、管理 WhatsApp 设备（扫码登录）、查看客户/会话/聊天记录等。

## 支持的平台

SaleSmartly 支持以下 22 个社媒渠道：

| ID | 渠道 | ID | 渠道 |
|----|------|----|------|
| 1 | Facebook Messenger | 12 | WhatsApp 个人号 |
| 2 | 聊天插件 | 13 | Instagram 评论 |
| 3 | Email | 14 | 企业微信 |
| 4 | Telegram | 15 | Telegram App |
| 5 | Instagram | 16 | TikTok App |
| 6 | LINE | 17 | TikTok 评论 |
| 7 | WhatsApp Business API | 18 | VKontakte |
| 8 | Facebook 评论 | 19 | Zalo App |
| 9 | 第三方渠道 | 20 | TikTok Business |
| 10 | Slack | 21 | TikTok Business 评论 |
| 11 | 微信客服 | 22 | YouTube |

## API 能力

- **客户管理**: 获取列表、新增、更新、批量标签、导入订单、批量分配
- **团队管理**: 获取团队成员
- **会话管理**: 获取会话/聊天记录、会话分配、结束会话、批量回聊、会话标签
- **营销管理**: 分流链接列表和记录
- **集成管理**: WhatsApp App（扫码登录/设备管理）、WhatsApp API、Messenger
- **报表**: 在线时长、大报表、客户分析

## 快速开始

```bash
cd salesmartly-app/server

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 填入你的 Token 和 Project ID

# 启动服务
npm start
```

打开 http://localhost:3000 ，输入你的 API Token 和 Project ID 即可使用。

## API Token 获取方式

1. 登录 [SaleSmartly](https://www.salesmartly.com/)
2. 进入 **项目设置** -> **企业开发设置** -> **API Token**
3. 复制 Token 和 Project ID

> 注意：此功能仅 Max 版本支持，Pro 版本不支持。

## 签名算法

所有 API 请求需要 `external-sign` 头部，算法为：
1. 将所有请求参数按 key 字典序排序
2. 拼接为 `token&key1=value1&key2=value2...`
3. 对拼接字符串做 MD5 哈希（32位小写）

本项目后端已自动处理签名。

## 项目结构

```
salesmartly-app/
  server/
    index.js          # Express 入口
    lib/salesmartly.js # SaleSmartly API 客户端封装
    routes/api.js      # API 路由
    .env.example       # 环境变量示例
  client/
    index.html         # 前端页面
    style.css          # 样式
    app.js             # 前端逻辑
```
