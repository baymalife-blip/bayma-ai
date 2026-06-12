// Низкоуровневое файловое хранилище (аналог провайдера-репозитория в NestJS).
// Все пути считаются от process.cwd(); каталоги создаются при старте.
import fs from 'fs';
import path from 'path';

export class StorageService {
  readonly root = process.cwd();
  readonly projectsDir = path.join(this.root, 'projects');
  readonly uploadsDir = path.join(this.root, 'uploads');
  readonly templatesDir = path.join(this.root, 'templates');
  readonly usersFile = path.join(this.root, 'users.json');
  readonly codesFile = path.join(this.root, 'codes.json');

  constructor() {
    fs.mkdirSync(this.projectsDir, { recursive: true });
    fs.mkdirSync(this.uploadsDir, { recursive: true });
  }

  readJson<T>(file: string, fallback: T): T {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
    } catch {
      return fallback;
    }
  }

  writeJson(file: string, data: unknown): void {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
  }

  readText(file: string): string {
    return fs.readFileSync(file, 'utf8');
  }

  exists(file: string): boolean {
    return fs.existsSync(file);
  }

  readBuffer(file: string): Buffer {
    return fs.readFileSync(file);
  }

  writeBuffer(file: string, buf: Buffer): void {
    fs.writeFileSync(file, buf);
  }

  remove(file: string): void {
    fs.unlinkSync(file);
  }

  listDir(dir: string): string[] {
    return fs.readdirSync(dir);
  }
}
