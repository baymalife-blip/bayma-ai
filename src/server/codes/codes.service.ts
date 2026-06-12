// Одноразовые коды доступа: активация добавляет пакет генераций пользователю.
import { StorageService } from '../common/storage.service';
import { UsersService } from '../users/users.service';
import { PAID_GENS } from '../config/constants';
import type { CodesMap, User } from '../common/types';

export interface UnlockResult {
  ok: boolean;
  added?: number;
  error?: string;
}

export class CodesService {
  constructor(
    private readonly storage: StorageService,
    private readonly users: UsersService,
  ) {}

  private load(): CodesMap {
    return this.storage.readJson<CodesMap>(this.storage.codesFile, {});
  }

  private save(codes: CodesMap): void {
    this.storage.writeJson(this.storage.codesFile, codes);
  }

  unlock(user: User, code: string): UnlockResult {
    const k = String(code || '').trim().toUpperCase();
    const codes = this.load();
    if (!codes[k]) return { ok: false, error: 'Код не найден. Проверьте написание.' };
    if (codes[k].used) return { ok: false, error: 'Этот код уже использован.' };
    codes[k].used = true;
    codes[k].usedAt = Date.now();
    codes[k].usedBy = user.id;
    this.save(codes);

    const users = this.users.load();
    if (users[user.id]) {
      users[user.id].bonusGens = (users[user.id].bonusGens || 0) + PAID_GENS;
      this.users.save(users);
    }
    return { ok: true, added: PAID_GENS };
  }
}
