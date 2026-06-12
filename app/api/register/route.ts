import { services } from '@server/container';
import { json, readJson, handle } from '@server/common/http';
import type { RegisterDto } from '@server/auth/dto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  return handle(async () => json(services.auth.register(await readJson<RegisterDto>(req))));
}
