// Доступ к пользователям + хеширование паролей (scrypt).
import crypto from 'crypto';
import { StorageService } from '../common/storage.service';
import type { User, UsersMap } from '../common/types';

export class UsersService {
  constructor(private readonly storage: StorageService) {}

  load(): UsersMap {
    return this.storage.readJson<UsersMap>(this.storage.usersFile, {});
  }

  save(users: UsersMap): void {
    this.storage.writeJson(this.storage.usersFile, users);
  }

  hashPw(pw: string | number, salt: string): string {
    return crypto.scryptSync(String(pw), salt, 32).toString('hex');
  }

  findByToken(token: string): User | null {
    if (!token) return null;
    return Object.values(this.load()).find((u) => u.token === token) || null;
  }

  findByLogin(login: string): User | null {
    const norm = String(login || '').trim().toLowerCase();
    return Object.values(this.load()).find((u) => u.login === norm) || null;
  }
}
