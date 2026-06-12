import { services } from '@server/container';
import { json, readJson } from '@server/common/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Проверка кода доступа: гасит код + добавляет пакет генераций пользователю.
export async function POST(req: Request): Promise<Response> {
  const user = services.auth.authenticate(req);
  if (!user) return json({ ok: false, error: 'Войдите в аккаунт, чтобы активировать код' }, 401);
  const { code } = await readJson<{ code?: string }>(req);
  return json(services.codes.unlock(user, code || ''));
}
