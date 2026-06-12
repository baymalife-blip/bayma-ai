// Оркестратор генерации: проверка лимита → выбор движка (лендинг / паспорт) → списание.
import { UsersService } from '../users/users.service';
import { ClaudeService } from './claude.service';
import { PassportService, PASSPORT_MARK } from './passport.service';
import { TEMPLATES } from './templates';
import { FREE_GENS } from '../config/constants';
import type { User, ChatMessage, Assets } from '../common/types';
import type { GenerateDto, GenerateResult } from './dto';

export class GenerationService {
  constructor(
    private readonly users: UsersService,
    private readonly claude: ClaudeService,
    private readonly passport: PassportService,
  ) {}

  async generate(user: User, dto: GenerateDto): Promise<GenerateResult> {
    const allowed = FREE_GENS + (user.bonusGens || 0);
    if ((user.gensUsed || 0) >= allowed) {
      return { limitReached: true, free: FREE_GENS, used: user.gensUsed || 0 };
    }

    const { templateKey, brief, assets, history = [] } = dto;

    let html: string;
    if (brief && brief.includes(PASSPORT_MARK)) {
      // Ниша «Цифровой паспорт» — фиксированный шаблон, меняются только данные
      html = await this.passport.generate(history, assets || {});
    } else {
      html = await this.claude.generateHtml(this.buildMessages(history, templateKey, brief, assets));
    }

    // Списываем одну генерацию
    const users = this.users.load();
    if (users[user.id]) {
      users[user.id].gensUsed = (users[user.id].gensUsed || 0) + 1;
      this.users.save(users);
    }
    const usedNow = users[user.id] ? users[user.id].gensUsed! : (user.gensUsed || 0) + 1;
    const remaining = Math.max(0, allowed - usedNow);
    return { html, remaining };
  }

  // Готовит сообщения для Claude: в первое user-сообщение вшивает стиль, бриф и загруженные ассеты.
  private buildMessages(
    history: ChatMessage[],
    templateKey?: string,
    brief?: string,
    assets?: Assets,
  ): ChatMessage[] {
    const tpl = TEMPLATES[templateKey || ''] || TEMPLATES.red;
    return history.map((m, i) => {
      if (i === 0 && m.role === 'user') {
        let prefix = `СТИЛЬ-ШАБЛОН: ${tpl.name}.\nОписание стиля: ${tpl.style}\n`;
        if (brief) prefix += `\nБРИФ НИШИ (как должен выглядеть идеальный сайт для этого бизнеса):\n${brief}\n`;
        if (assets && (assets.logo || (assets.photos && assets.photos.length))) {
          prefix += `\nЗАГРУЖЕННЫЕ ИЗОБРАЖЕНИЯ ПОЛЬЗОВАТЕЛЯ — используй ИМЕННО их, это приоритет над стоковыми фото. Вставляй ссылки как есть в атрибут src (они уже рабочие):\n`;
          if (assets.logo) prefix += `- ЛОГОТИП: ${assets.logo} — размести в шапке (nav) и в футере; масштабируй аккуратно, сохраняй пропорции.\n`;
          if (assets.photos && assets.photos.length) prefix += `- ФОТО БИЗНЕСА (${assets.photos.length} шт): ${assets.photos.join(', ')} — используй их в герое и галерее в первую очередь. Для оставшихся мест можно дополнить фото с Unsplash.\n`;
        }
        return { role: 'user', content: `${prefix}\nИНФОРМАЦИЯ О БИЗНЕСЕ:\n${m.content}` };
      }
      return m;
    });
  }
}
