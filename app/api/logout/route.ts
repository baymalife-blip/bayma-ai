import { services } from '@server/container';
import { json } from '@server/common/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  services.auth.logout(services.auth.authenticate(req));
  return json({ ok: true });
}
