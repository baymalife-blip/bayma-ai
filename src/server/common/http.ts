// HTTP-утилиты для тонких контроллеров (route-хендлеров).
import { HttpError } from './http-error';

// Единый JSON-ответ (не зависим от наличия статического Response.json в рантайме).
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

// Извлечь Bearer-токен из заголовка Authorization.
export function getBearerToken(req: Request): string {
  const h = req.headers.get('authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}

// Безопасный разбор тела запроса (как в оригинале: при ошибке — {}).
export async function readJson<T = Record<string, any>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

// Обёртка контроллера: ловит HttpError и отдаёт нужный статус/тело.
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof HttpError) return json(e.body, e.status);
    const message = e instanceof Error ? e.message : 'Внутренняя ошибка';
    return json({ error: message }, 500);
  }
}
