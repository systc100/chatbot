# Website AI Chatbot

可嵌入任意网站的 AI 聊天机器人组件，基于 OpenAI API。

## 功能特点

- 一行代码接入任意网站
- 现代化聊天 UI（悬浮按钮 + 对话窗口）
- 支持自定义主题色、标题、欢迎语
- 后端代理 API 请求，保护 API Key 安全
- 响应式设计，支持移动端

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 OpenAI API Key：

```
OPENAI_API_KEY=sk-your-api-key-here
```

### 3. 启动服务

```bash
npm start
```

访问 http://localhost:3000/demo.html 查看演示页面。

## 接入你的网站

在网站 HTML 的 `</body>` 标签前添加：

```html
<script
  src="https://your-domain.com/chatbot-widget.js"
  data-api-url="https://your-domain.com"
  data-title="AI 助手"
  data-subtitle="在线客服"
  data-welcome="你好！有什么可以帮你的吗？"
  data-primary-color="#4f46e5"
  data-position="right"
></script>
```

### 配置参数

| 属性 | 说明 | 默认值 |
|------|------|--------|
| `data-api-url` | 后端 API 地址 | 当前页面域名 |
| `data-title` | 聊天窗口标题 | AI 助手 |
| `data-subtitle` | 副标题 | 在线客服 |
| `data-welcome` | 欢迎消息 | 你好！我是 AI 助手... |
| `data-primary-color` | 主题色 | #4f46e5 |
| `data-position` | 位置 (right / left) | right |

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `OPENAI_API_KEY` | OpenAI API 密钥（必填） | — |
| `PORT` | 服务端口 | 3000 |
| `OPENAI_MODEL` | AI 模型 | gpt-4o-mini |
| `CHATBOT_SYSTEM_PROMPT` | 系统提示词 | 客服助手 |
| `ALLOWED_ORIGINS` | CORS 允许的域名 | * |

## 部署

将项目部署到任意 Node.js 托管平台（Vercel、Railway、Render、自有服务器等），确保：

1. 设置 `OPENAI_API_KEY` 环境变量
2. 生产环境建议将 `ALLOWED_ORIGINS` 设为你的网站域名
3. 将 `chatbot-widget.js` 和 `chatbot-widget.css` 部署到 CDN 或同一域名下

## 项目结构

```
├── public/
│   ├── chatbot-widget.js    # 可嵌入的聊天组件
│   ├── chatbot-widget.css   # 组件样式
│   └── demo.html            # 演示页面
├── server/
│   └── index.js             # 后端 API 服务
├── .env.example
└── package.json
```

## API

### `POST /api/chat`

发送聊天消息。

**请求体：**

```json
{
  "messages": [
    { "role": "user", "content": "你好" }
  ]
}
```

**响应：**

```json
{
  "reply": "你好！有什么可以帮你的吗？"
}
```

### `GET /api/health`

健康检查，返回 AI 服务是否已配置。

## License

MIT
