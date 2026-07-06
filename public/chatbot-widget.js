(function () {
  'use strict';

  const script = document.currentScript;
  const config = {
    apiUrl: script?.getAttribute('data-api-url') || window.location.origin,
    title: script?.getAttribute('data-title') || 'AI 助手',
    subtitle: script?.getAttribute('data-subtitle') || '在线客服',
    welcome: script?.getAttribute('data-welcome') || '你好！我是 AI 助手，有什么可以帮你的吗？',
    primaryColor: script?.getAttribute('data-primary-color') || '#4f46e5',
    position: script?.getAttribute('data-position') || 'right',
  };

  const state = {
    isOpen: false,
    isLoading: false,
    messages: [],
  };

  function loadCSS() {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    const src = script.src.replace(/chatbot-widget\.js.*$/, 'chatbot-widget.css');
    link.href = src;
    document.head.appendChild(link);
  }

  function createElement(tag, className, html) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (html) el.innerHTML = html;
    return el;
  }

  function renderMessages() {
    const container = document.getElementById('ai-chatbot-messages');
    container.innerHTML = '';

    state.messages.forEach((msg) => {
      const div = createElement('div', `ai-chatbot-message ${msg.role}`);
      div.textContent = msg.content;
      container.appendChild(div);
    });

    if (state.isLoading) {
      const typing = createElement('div', 'ai-chatbot-message assistant typing');
      typing.innerHTML = '<span class="ai-chatbot-dot"></span><span class="ai-chatbot-dot"></span><span class="ai-chatbot-dot"></span>';
      container.appendChild(typing);
    }

    container.scrollTop = container.scrollHeight;
  }

  async function sendMessage(text) {
    if (!text.trim() || state.isLoading) return;

    state.messages.push({ role: 'user', content: text.trim() });
    state.isLoading = true;
    renderMessages();

    const input = document.getElementById('ai-chatbot-input');
    const sendBtn = document.getElementById('ai-chatbot-send');
    input.value = '';
    input.disabled = true;
    sendBtn.disabled = true;

    try {
      const res = await fetch(`${config.apiUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: state.messages }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Request failed');
      }

      state.messages.push({ role: 'assistant', content: data.reply });
    } catch (err) {
      state.messages.push({
        role: 'assistant',
        content: '抱歉，暂时无法连接 AI 服务，请稍后再试。',
      });
      console.error('[AI Chatbot]', err);
    }

    state.isLoading = false;
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
    renderMessages();
  }

  function toggleChat(open) {
    state.isOpen = open ?? !state.isOpen;
    const win = document.getElementById('ai-chatbot-window');
    const toggle = document.getElementById('ai-chatbot-toggle');

    win.classList.toggle('open', state.isOpen);

    if (state.isOpen) {
      toggle.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
      document.getElementById('ai-chatbot-input').focus();
    } else {
      toggle.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>';
    }
  }

  function init() {
    loadCSS();

    const root = createElement('div', 'ai-chatbot-root');
    root.style.setProperty('--chatbot-primary', config.primaryColor);

    if (config.position === 'left') {
      root.innerHTML = `
        <style>
          .ai-chatbot-toggle { left: 24px; right: auto; }
          .ai-chatbot-window { left: 24px; right: auto; }
        </style>
      `;
    }

    const toggle = createElement('button', 'ai-chatbot-toggle');
    toggle.id = 'ai-chatbot-toggle';
    toggle.setAttribute('aria-label', '打开聊天');
    toggle.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>';
    toggle.addEventListener('click', () => toggleChat());

    const win = createElement('div', 'ai-chatbot-window');
    win.id = 'ai-chatbot-window';
    win.innerHTML = `
      <div class="ai-chatbot-header">
        <div class="ai-chatbot-header-info">
          <div class="ai-chatbot-avatar">🤖</div>
          <div>
            <div class="ai-chatbot-title">${escapeHtml(config.title)}</div>
            <div class="ai-chatbot-subtitle">${escapeHtml(config.subtitle)}</div>
          </div>
        </div>
        <button class="ai-chatbot-close" id="ai-chatbot-close" aria-label="关闭">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
          </svg>
        </button>
      </div>
      <div class="ai-chatbot-messages" id="ai-chatbot-messages"></div>
      <div class="ai-chatbot-input-area">
        <textarea class="ai-chatbot-input" id="ai-chatbot-input" placeholder="输入消息..." rows="1"></textarea>
        <button class="ai-chatbot-send" id="ai-chatbot-send" aria-label="发送">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
          </svg>
        </button>
      </div>
      <div class="ai-chatbot-powered">Powered by AI</div>
    `;

    root.appendChild(win);
    root.appendChild(toggle);
    document.body.appendChild(root);

    state.messages.push({ role: 'assistant', content: config.welcome });
    renderMessages();

    document.getElementById('ai-chatbot-close').addEventListener('click', () => toggleChat(false));

    const input = document.getElementById('ai-chatbot-input');
    const sendBtn = document.getElementById('ai-chatbot-send');

    sendBtn.addEventListener('click', () => sendMessage(input.value));

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(input.value);
      }
    });

    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 100) + 'px';
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
