import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Главная страница — статичный фронтенд BAYMA AI Studio.
export async function GET(): Promise<Response> {
  const html = fs.readFileSync(path.join(process.cwd(), 'ui-index.html'), 'utf8');
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
