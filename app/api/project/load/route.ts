import { services } from '@server/container';
import { json, readJson } from '@server/common/http';
import type { ProjectIdDto } from '@server/projects/dto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  const user = services.auth.authenticate(req);
  if (!user) return json({ error: 'Войдите в аккаунт, чтобы сохранять проекты' }, 401);
  const dto = await readJson<ProjectIdDto>(req);
  const p = services.projects.load(dto.id, user.id);
  return json(p || { error: 'Проект не найден' }, p ? 200 : 404);
}
