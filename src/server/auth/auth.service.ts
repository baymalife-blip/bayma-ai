// Регистрация, вход, выход, профиль + аутентификация запроса по Bearer-токену.
import crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { HttpError } from '../common/http-error';
import { getBearerToken } from '../common/http';
import { FREE_GENS } from '../config/constants';
import type { User } from '../common/types';
import type { RegisterDto, LoginDto, AuthResult, MeResult } from './dto';

export class AuthService {
  constructor(private readonly users: UsersService) {}

  // Возвращает пользователя по токену запроса или null (контроллер сам решает текст 401).
  authenticate(req: Request): User | null {
    return this.users.findByToken(getBearerToken(req));
  }

  register(dto: RegisterDto): AuthResult {
    const { name, login, password } = dto;
    if (!name || !login || !password || String(password).length < 4) {
      throw new HttpError(400, { error: 'Заполните имя, логин и пароль (от 4 символов)' });
    }
    const users = this.users.load();
    const loginNorm = String(login).trim().toLowerCase();
    if (Object.values(users).some((u) => u.login === loginNorm)) {
      throw new HttpError(400, { error: 'Такой логин уже занят — попробуйте войти' });
    }
    const id = 'u' + Date.now() + Math.random().toString(36).slice(2, 7);
    const salt = crypto.randomBytes(16).toString('hex');
    const token = crypto.randomBytes(24).toString('hex');
    users[id] = {
      id,
      name: String(name).trim().slice(0, 60),
      login: loginNorm,
      salt,
      pass: this.users.hashPw(password, salt),
      token,
      createdAt: Date.now(),
    };
    this.users.save(users);
    return { token, name: users[id].name };
  }

  login(dto: LoginDto): AuthResult {
    const { login, password } = dto;
    const users = this.users.load();
    const u = Object.values(users).find(
      (x) => x.login === String(login || '').trim().toLowerCase(),
    );
    if (!u || u.pass !== this.users.hashPw(password || '', u.salt)) {
      throw new HttpError(401, { error: 'Неверный логин или пароль' });
    }
    u.token = crypto.randomBytes(24).toString('hex');
    this.users.save(users);
    return { token: u.token, name: u.name };
  }

  logout(user: User | null): void {
    if (!user) return;
    const users = this.users.load();
    if (users[user.id]) {
      users[user.id].token = '';
      this.users.save(users);
    }
  }

  me(user: User): MeResult {
    const allowed = FREE_GENS + (user.bonusGens || 0);
    return {
      id: user.id,
      name: user.name,
      login: user.login,
      free: FREE_GENS,
      used: user.gensUsed || 0,
      bonus: user.bonusGens || 0,
      remaining: Math.max(0, allowed - (user.gensUsed || 0)),
    };
  }
}
