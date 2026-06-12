import { services } from '@server/container';
import { json, readJson, handle } from '@server/common/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Загрузка лого/фото (приходит как data:URL в JSON).
export async function POST(req: Request): Promise<Response> {
  return handle(async () => {
    const { dataUrl } = await readJson<{ dataUrl?: string }>(req);
    return json(services.uploads.saveDataUrl(dataUrl || ''));
  });
}
