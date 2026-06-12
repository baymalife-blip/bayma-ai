import { services } from '@server/container';
import { json, readJson } from '@server/common/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  try {
    const { html } = await readJson<{ html?: string }>(req);
    if (!html) throw new Error('Нет сайта для публикации');
    return json({ url: await services.netlify.publish(html) });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const msg =
      message === 'NO_NETLIFY'
        ? 'Не задан токен Netlify. Добавь в .env.local строку NETLIFY_TOKEN=твой_токен и перезапусти сервер. Токен бесплатно: app.netlify.com → User settings → Applications → New access token.'
        : message;
    return json({ error: msg }, 500);
  }
}
