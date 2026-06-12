// Публикация сайта на Netlify (без zip, через digest-деплой).
import path from 'path';
import crypto from 'crypto';
import { uniq } from 'lodash';
import { StorageService } from '../common/storage.service';

const API = 'https://api.netlify.com/api/v1';

export class NetlifyService {
  constructor(private readonly storage: StorageService) {}

  async publish(html: string): Promise<string> {
    const token = process.env.NETLIFY_TOKEN;
    if (!token) throw new Error('NO_NETLIFY');
    const auth = { Authorization: `Bearer ${token}` };

    // 1. Создаём новый сайт (получаем уникальный адрес *.netlify.app)
    let r = await fetch(`${API}/sites`, {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/json' },
      body: '{}',
    });
    if (!r.ok) throw new Error(`Netlify create ${r.status}: ${await r.text()}`);
    const site = await r.json();

    // 2. Собираем файлы: index.html + загруженные фото, на которые ссылается сайт
    const files: Record<string, Buffer> = { '/index.html': Buffer.from(html, 'utf8') };
    const refs = uniq(html.match(/\/uploads\/[A-Za-z0-9._-]+/g) || []);
    for (const ref of refs) {
      const f = path.join(this.storage.uploadsDir, path.basename(ref));
      if (this.storage.exists(f)) files[ref] = this.storage.readBuffer(f);
    }

    // Хеши и обратная карта sha→путь
    const digest: Record<string, string> = {};
    const shaToPath: Record<string, string> = {};
    for (const [p, buf] of Object.entries(files)) {
      const sha = crypto.createHash('sha1').update(buf).digest('hex');
      digest[p] = sha;
      shaToPath[sha] = p;
    }

    r = await fetch(`${API}/sites/${site.id}/deploys`, {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({ files: digest }),
    });
    if (!r.ok) throw new Error(`Netlify deploy ${r.status}: ${await r.text()}`);
    const deploy = await r.json();

    // 3. Загружаем все требуемые файлы
    for (const sha of (deploy.required || []) as string[]) {
      const p = shaToPath[sha];
      if (!p) continue;
      r = await fetch(`${API}/deploys/${deploy.id}/files${p}`, {
        method: 'PUT',
        headers: { ...auth, 'content-type': 'application/octet-stream' },
        body: new Uint8Array(files[p]),
      });
      if (!r.ok) throw new Error(`Netlify upload ${r.status}: ${await r.text()}`);
    }

    // 4. Ждём, пока деплой станет "ready" (до ~25 сек)
    for (let i = 0; i < 25; i++) {
      const d = await (await fetch(`${API}/deploys/${deploy.id}`, { headers: auth })).json();
      if (d.state === 'ready') break;
      await new Promise((s) => setTimeout(s, 1000));
    }

    return site.ssl_url || site.url;
  }
}
