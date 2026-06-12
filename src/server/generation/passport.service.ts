// Движок ниши «Цифровой паспорт»: фиксированный дизайн, меняются только данные.
import path from 'path';
import { StorageService } from '../common/storage.service';
import { ClaudeService } from './claude.service';
import type { Assets, ChatMessage, PassportData } from '../common/types';

// Маркер в брифе ниши, по которому понимаем: это паспорт, а не обычный лендинг.
export const PASSPORT_MARK = 'PASSPORT_V1';

// 4 иконки для блока «Анализ личности» (циклически)
const ATTR_ICONS = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 2a4 4 0 014 4c0 2-1 3-1 5h-6c0-2-1-3-1-5a4 4 0 014-4z"/><path d="M9 17h6M10 20h4"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18" stroke-opacity=".5"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20"/><circle cx="12" cy="12" r="10"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z"/></svg>',
];

const PLACEHOLDER_PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#08161f"/><g fill="none" stroke="#22d3ee" stroke-width="3"><circle cx="100" cy="78" r="34"/><path d="M40 178c0-36 28-58 60-58s60 22 60 58"/></g></svg>',
  );

const DEFAULT_SKILLS = [
  { name: 'AI TOOLS', pct: 90 }, { name: 'WEB', pct: 85 }, { name: 'MARKETING', pct: 80 },
  { name: 'STRATEGY', pct: 82 }, { name: 'CONTENT', pct: 78 },
];
const DEFAULT_MODULES = [
  { name: 'ПРОЕКТЫ', sub: 'active projects', pct: 80, unit: 'проектов', base: 24 },
  { name: 'ОПЫТ', sub: 'years in field', pct: 88, unit: 'лет', base: 7 },
  { name: 'КЛИЕНТЫ', sub: 'happy clients', pct: 92, unit: 'клиентов', base: 320 },
  { name: 'НАВЫКИ', sub: 'mastered skills', pct: 85, unit: 'навыков', base: 18 },
  { name: 'ЦЕЛИ', sub: 'goals ahead', pct: 70, unit: 'целей', base: 12 },
];

const up = (s: unknown): string => String(s == null ? '' : s).toUpperCase();
const txt = (s: unknown): string => String(s == null ? '' : s);
const attrEsc = (s: unknown): string => txt(s).replace(/"/g, '&quot;');

// Системный промт для извлечения данных человека в строгий JSON.
export const EXTRACTION_SYSTEM = `Ты — модуль извлечения данных для конструктора «цифровой паспорт личности».
На вход — свободное описание человека (имя, факты о себе). Верни ТОЛЬКО валидный JSON (без markdown, без пояснений) по схеме:
{
 "name": "короткое отображаемое имя ЗАГЛАВНЫМИ латиницей или как есть, напр. BAYEL",
 "fullName": "полное ФИО как написал пользователь",
 "dob": "дата рождения как есть или пусто",
 "status": "короткий статус: ЖЕНАТ/ХОЛОСТ + роль, напр. 'ЖЕНАТ · ОСНОВАТЕЛЬ'",
 "location": "город, страна",
 "focus": "2-3 ключевых тега через пробел/точку, напр. 'AI · СПОРТ · БИЗНЕС'",
 "role": "кем является одной фразой",
 "slogan": "1 короткая мощная фраза-слоган от лица человека",
 "sloganSub": "подстрочник к слогану (1 строка)",
 "attrs": [ {"title":"...", "desc":"короткое описание"} ],  // 4 штуки: главные интересы/сферы/семья
 "skills": [ {"name":"НАЗВАНИЕ", "pct":90} ],               // ровно 5, проценты 60..98
 "timeline": [ {"year":"2000", "text":"короткая строка события"} ], // 4-6 ключевых вех жизни
 "travel": ["Страна1","Страна2"],                          // страны, где был (если есть)
 "modules": [ {"name":"...", "sub":"англ. подпись", "pct":85, "unit":"русское слово ед.изм", "base":320} ], // 5 — проекты/бизнесы/достижения; если нет — пусто
 "about": "3-5 строк о человеке для терминала (через \\n)",
 "socials": {"telegram":"","instagram":"","youtube":"","linkedin":"","tiktok":"","whatsapp":""}
}
Правила: заполняй ОСМЫСЛЕННО на основе описания, домысливай разумно и красиво в духе «личность будущего 2050». Язык значений — русский (кроме коротких англ. подписей и НАЗВАНИЙ навыков). Не выдумывай соцсети, если их нет — оставь пустыми. Верни строго JSON.`;

export class PassportService {
  constructor(
    private readonly storage: StorageService,
    private readonly claude: ClaudeService,
  ) {}

  // Чистая функция: подставляет данные человека в фиксированный шаблон.
  build(template: string, data: PassportData, assets: Assets): string {
    const d = data || {};
    const a = assets || {};

    const name = up(d.name || (d.fullName ? String(d.fullName).split(/\s+/).pop() : 'PASSPORT'));
    const fullName = txt(d.fullName || d.name || 'Цифровой паспорт');
    const role = txt(d.role || '');
    const location = txt(d.location || '—');

    // --- skills ---
    const skills = (Array.isArray(d.skills) && d.skills.length ? d.skills : DEFAULT_SKILLS).slice(0, 5);
    const SKILLS = skills
      .map((s: any) => {
        const p = Math.max(1, Math.min(100, parseInt(s.pct, 10) || 80));
        return `        <div class="skill"><div class="top"><span>${up(s.name)}</span><b>${p}%</b></div><div class="bar"><i data-w="${p}"></i></div></div>`;
      })
      .join('\n');

    // --- timeline ---
    const timeline = Array.isArray(d.timeline) ? d.timeline : [];
    const TIMELINE = (timeline.length ? timeline : [{ year: '', text: '' }])
      .filter((t: any) => t && (t.year || t.text))
      .map((t: any) => `        <div class="tl" data-log="${attrEsc(t.text)}"><div class="yr">[${txt(t.year)}]</div><div class="log"></div></div>`)
      .join('\n');

    // --- attrs ---
    const attrs = (Array.isArray(d.attrs) ? d.attrs : []).slice(0, 4);
    const ATTRS = attrs
      .map((x: any, i: number) => `        <div class="attr"><div class="ic">${ATTR_ICONS[i % 4]}</div><div><h4>${txt(x.title)}</h4><p>${txt(x.desc)}</p></div></div>`)
      .join('\n');

    // --- travel ---
    const travel = (Array.isArray(d.travel) ? d.travel : []).filter(Boolean);
    const TRAVEL_SUB = travel.length ? travel.map(up).join(' · ') : 'GLOBAL NETWORK';
    const TRAVEL_LEGEND =
      `        <span class="hq"><i></i>${txt(location)} — HQ</span>\n` +
      (travel.length ? '        ' + travel.map((c: any) => `<span><i></i>${txt(c)}</span>`).join('') : '');

    // --- modules ---
    const modules = (Array.isArray(d.modules) && d.modules.length ? d.modules : DEFAULT_MODULES).slice(0, 5);
    const MODULES = modules
      .map((m: any) => {
        const pct = Math.max(1, Math.min(100, parseInt(m.pct, 10) || 80));
        const unit = txt(m.unit || 'units');
        const base = parseInt(m.base, 10) || 100;
        return `      <div class="panel module reveal glitch" data-prog="${pct}" data-tele="${attrEsc(unit)}" data-base="${base}"><span class="br-tr"></span><span class="br-bl"></span><div class="ring-prog"><svg width="104" height="104"></svg><div class="val">0%</div></div><h3>${up(m.name)}</h3><p>${txt(m.sub || '')}</p><div class="telemetry">◉ 0 ${txt(unit)}</div></div>`;
      })
      .join('\n');

    // --- terminal responses ---
    const soc = d.socials || {};
    const socLines: string[] = [];
    if (soc.telegram) socLines.push('  Telegram  : ' + soc.telegram);
    if (soc.instagram) socLines.push('  Instagram : ' + soc.instagram);
    if (soc.youtube) socLines.push('  YouTube   : ' + soc.youtube);
    if (soc.linkedin) socLines.push('  LinkedIn  : ' + soc.linkedin);
    if (soc.tiktok) socLines.push('  TikTok    : ' + soc.tiktok);
    if (soc.whatsapp) socLines.push('  WhatsApp  : ' + soc.whatsapp);
    const responses = {
      help: '<span class="c">AVAILABLE COMMANDS</span>\n  about    — кто это\n  skills   — компетенции\n  travel   — страны\n  projects — проекты\n  contact  — соцсети\n  clear    — очистить',
      about: '<span class="c">// IDENTITY</span>\n' + (txt(d.about) || `${fullName}${role ? ' — ' + role : ''}. ${location}.`),
      skills: '<span class="c">// CAPABILITY MATRIX</span>\n' + skills.map((s: any) => '  ' + up(s.name) + ' '.repeat(Math.max(1, 14 - up(s.name).length)) + (parseInt(s.pct, 10) || 80) + '%').join('\n'),
      travel: '<span class="y">// VISITED NODES</span>\n' + (travel.length ? travel.map((c: any) => '  ◉ ' + c).join('\n') : '  ◉ —'),
      projects: '<span class="c">// SUBSYSTEMS</span>\n' + modules.map((m: any) => '  ◉ ' + up(m.name)).join('\n'),
      contact: '<span class="c">// COMMS</span>\n' + (socLines.length ? socLines.join('\n') : '  —'),
      whoami: '<span class="g">' + name.toLowerCase() + (role ? ' — ' + role : '') + ' // ROOT</span>',
    };

    const JARVIS = (
      'Идентификация подтверждена. Передо мной — ' +
      fullName +
      (role ? ', ' + role : '') +
      '. Доступ к цифровому паспорту открыт. Добро пожаловать в будущее.'
    ).replace(/'/g, '’');

    const SLOGAN_HTML = d.slogan
      ? '«' + txt(d.slogan) + '»' + (d.sloganSub ? '<br>' + txt(d.sloganSub) : '')
      : 'Цифровая личность нового поколения.';

    const PHOTO = a.photos && a.photos.length ? a.photos[0] : d.photo || PLACEHOLDER_PHOTO;

    const map: Record<string, string> = {
      NAME: name,
      FULLNAME: fullName,
      FULLNAME_UP: up(fullName),
      DOB: txt(d.dob || '—'),
      IDNO: txt(d.idNo || 'ID-' + name.replace(/[^A-Z0-9]/g, '').slice(0, 6) + '-001'),
      STATUS: up(d.status || 'ACTIVE'),
      LOCATION: location,
      FOCUS: up(d.focus || (skills[0] ? skills[0].name : 'AI')),
      SLOGAN_HTML,
      ATTRS: ATTRS || '',
      SKILLS,
      TIMELINE: TIMELINE || '',
      TRAVEL_SUB,
      TRAVEL_LEGEND,
      MODULES_TITLE: up(d.modulesTitle || 'СИСТЕМЫ И ПРОЕКТЫ'),
      MODULES_SUB: txt(d.modulesSub || 'ACTIVE SUBSYSTEMS — REAL-TIME TELEMETRY'),
      MODULES,
      JARVIS,
      RESPONSES: JSON.stringify(responses),
      PHOTO,
    };

    let html = template;
    for (const k in map) html = html.split('{{' + k + '}}').join(map[k]);

    // hide empty sections gracefully
    if (!attrs.length) html = html.replace(/<!-- AI PROFILE ANALYSIS -->[\s\S]*?<\/section>/, '');
    if (!timeline.length) html = html.replace(/<!-- TIMELINE -->[\s\S]*?<\/section>/, '');

    const left = html.match(/\{\{[A-Z_]+\}\}/g);
    if (left) throw new Error('Незаполненные токены: ' + [...new Set(left)].join(', '));
    return html;
  }

  // Из описания человека → JSON-данные → подстановка в фиксированный шаблон.
  async generate(history: ChatMessage[], assets: Assets): Promise<string> {
    const userText = (history || [])
      .filter((m) => m.role === 'user')
      .map((m) => m.content)
      .join('\n\n');
    const raw = await this.claude.generateText(
      EXTRACTION_SYSTEM,
      [{ role: 'user', content: userText || 'Создай цифровой паспорт.' }],
      4000,
    );
    let jsonText = raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const s = jsonText.indexOf('{');
    const e = jsonText.lastIndexOf('}');
    if (s >= 0 && e > s) jsonText = jsonText.slice(s, e + 1);
    let data: PassportData;
    try {
      data = JSON.parse(jsonText);
    } catch (err) {
      throw new Error('Не удалось разобрать данные паспорта: ' + (err as Error).message);
    }
    const tpl = this.storage.readText(path.join(this.storage.templatesDir, 'digital-passport.html'));
    return this.build(tpl, data, assets);
  }
}
