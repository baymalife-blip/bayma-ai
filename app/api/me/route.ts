import { services } from '@server/container';
import { json } from '@server/common/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request): Promise<Response> {
  const user = services.auth.authenticate(req);
  if (!user) return json({ error: 'Не авторизован' }, 401);
  return json(services.auth.me(user));
}
