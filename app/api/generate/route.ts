import { services } from '@server/container';
import { json, readJson } from '@server/common/http';
import type { GenerateDto } from '@server/generation/dto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  const user = services.auth.authenticate(req);
  if (!user) return json({ error: 'Войдите или зарегистрируйтесь, чтобы создавать сайты', needAuth: true }, 401);
  const dto = await readJson<GenerateDto>(req);
  try {
    return json(await services.generation.generate(user, dto));
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const msg =
      message === 'NO_KEY'
        ? 'Не задан API-ключ. Создай файл .env.local со строкой ANTHROPIC_API_KEY=твой_ключ и перезапусти сервер.'
        : message;
    return json({ error: msg }, 500);
  }
}
