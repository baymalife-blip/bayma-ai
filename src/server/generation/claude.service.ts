// Клиент Claude API: потоковая генерация HTML и обычный текстовый вызов.
import { MODEL } from '../config/constants';
import { SYSTEM_PROMPT } from './templates';
import type { ChatMessage } from '../common/types';

const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';

export class ClaudeService {
  private apiKey(): string {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error('NO_KEY');
    return key;
  }

  // Потоковый вызов (stream:true) — собираем HTML на сервере, чтобы большие сайты не обрезались.
  async generateHtml(messages: ChatMessage[]): Promise<string> {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey(),
        'anthropic-version': API_VERSION,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 32000,
        stream: true,
        system: SYSTEM_PROMPT,
        messages,
      }),
    });

    if (!res.ok) {
      throw new Error(`API ${res.status}: ${await res.text()}`);
    }
    if (!res.body) {
      throw new Error('API: пустой поток ответа');
    }

    // Разбор SSE-потока
    let html = '';
    let buffer = '';
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? ''; // последняя, возможно неполная строка — оставляем в буфере
      for (const line of lines) {
        const t = line.trim();
        if (!t.startsWith('data:')) continue;
        const payload = t.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const ev = JSON.parse(payload);
          if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') {
            html += ev.delta.text;
          }
        } catch {
          /* пропускаем служебные строки */
        }
      }
    }

    return html
      .replace(/^```html\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
  }

  // Обычный (непотоковый) вызов — для извлечения данных в JSON.
  async generateText(system: string, messages: ChatMessage[], maxTokens = 4000): Promise<string> {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey(),
        'anthropic-version': API_VERSION,
      },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, system, messages }),
    });
    if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
    const data = await res.json();
    return ((data.content || []) as Array<{ text?: string }>).map((b) => b.text || '').join('');
  }
}
