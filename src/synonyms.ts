/**
 * Lightweight deterministic cross-lingual (RU/UK -> EN) and technical synonym expansion.
 * Carefully avoids false prefix collisions and overly broad everyday Russian/English words.
 */
export interface SynonymRule {
  pattern: RegExp;
  terms: string[];
}

export const SYNONYM_RULES: SynonymRule[] = [
  // Security & Secrets (strict Russian inflection on "ключ" so "ключевые ошибки" does not match)
  { pattern: /^(утеч|утек|секрет|парол|креденш|ключи|ключей|ключам|ключ[а-я]{0,2}$|leak|secret|credential|gitleaks)/, terms: ['secret', 'leak', 'credential', 'gitleaks', 'env'] },
  { pattern: /^(уязвим|пентест|взлом|аудит|хакинг|хакер|дыр[ауы]?$|cve|pentest|vuln|security)/, terms: ['security', 'pentest', 'vulnerability', 'cve', 'audit', 'semgrep', 'owasp', 'trivy'] },
  { pattern: /^(малвар|вирус|песочниц|ioc|фишинг|malware|sandbox)/, terms: ['malware', 'sandbox', 'ioc', 'enrichment', 'pipeline'] },
  { pattern: /^(sast|dast|zap|codeql|semgrep)$/, terms: ['sast', 'dast', 'zap', 'semgrep', 'pipeline', 'github'] },
  { pattern: /^(guardrail|джейлбрейк|инъекц)/, terms: ['guardrails', 'llm', 'llama', 'nemo'] },
  { pattern: /^(корс|cors|префлайт|preflight)/, terms: ['cors', 'preflight', 'origin', 'options', 'credentials'] },

  // Code quality, review, debugging, memory, TDD
  { pattern: /^(ревью|ревю|упрост|оверинжинир|лишн|зайв|yagni|simplify|bloat)/, terms: ['review', 'simplify', 'yagni', 'over-engineering'] },
  { pattern: /^(баг|отлад|зависа|падает|умира|краш|рейс|дедлок|debug|diagnos|crash|stall|race)/, terms: ['debug', 'diagnose', 'bug', 'root-cause', 'debugger', 'deadlock'] },
  { pattern: /^(памят|хип|утеч.*пам|oom|137|heap|memory)/, terms: ['memory', 'heap', 'leak', 'oomkilled', 'profiler'] },
  { pattern: /^(докер|контейнер|образ|docker|container)/, terms: ['docker', 'container', 'image'] },
  { pattern: /^(кубер|под|поды|k8s|kubernetes)/, terms: ['kubernetes', 'k8s', 'pod', 'oomkilled'] },
  { pattern: /^(тдд|tdd|red-green)$/, terms: ['tdd', 'test', 'integration', 'refactor'] },
  { pattern: /^(раст|tokio|токио|асинхрон)/, terms: ['rust', 'tokio', 'async', 'deadlock'] },

  // Diagrams & UI (avoid generic "верстк" / "схем")
  { pattern: /^(диаграмм|блок-схем|тополог|flowchart|diagram)/, terms: ['diagram', 'architecture', 'svg', 'flow'] },
  { pattern: /^(дизайн|лендинг|hallmark)/, terms: ['design', 'website', 'ui', 'layout'] },
  { pattern: /^(окн|десктоп|скриншот|uia|hwnd|aida|hwinfo)/, terms: ['windows', 'win-ui', 'desktop', 'uia', 'hwnd', 'ocr'] },

  // Video, Audio, Media, YouTube (strict "видео" so "видеокарта" does not match; support "youtu" from youtu.be)
  { pattern: /^(ютуб|youtu|youtube|субтитр|транскрип)/, terms: ['youtube', 'transcript', 'subtitles', 'chapters', 'analyzer'] },
  { pattern: /^(видео$|видеоролик|видеомонтаж|ролик|клип|фильм|раскадров|монтаж|ожив|клинг|ремоушн|shorts|reels|tiktok)/, terms: ['video', 'clip', 'storyboard', 'reels', 'compositing', 'kling', 'remotion'] },
  { pattern: /^(генерац)/, terms: ['generate', 'generation'] },
  { pattern: /^(имедж|картинк)/, terms: ['image'] },
  { pattern: /^(анимац|motion|easing|lottie|framer|gsap)/, terms: ['animation', 'motion', 'recreate', 'gsap', 'framer'] },
  { pattern: /^(озвуч|диктор|voiceover|tts|elevenlabs)/, terms: ['voiceover', 'audio', 'tts', 'elevenlabs', 'speech'] },
  { pattern: /^(референс|character)/, terms: ['character', 'reference', 'sheet', 'design'] },

  // Android / TV / Mobile
  { pattern: /^(телик|телевизор|приставк|debloat|xiaomi|tcl|hisense|cleanyourtv)/, terms: ['android', 'tv', 'debloat', 'ads', 'cleanyourtv', 'adb', 'launcher'] },
  { pattern: /^(андроид|эмулятор|телефон|смартфон|avd|apk|adb|compose)/, terms: ['android', 'adb', 'avd', 'compose', 'preview', 'device'] },

  // Comms: Telegram & Email (support explicit "тг", require explicit telegram/mtproto instead of bare "канал")
  { pattern: /^(тг$|телеграм|телега|дайджест|telethon|mtproto|telegram)/, terms: ['telegram', 'mtproto', 'telethon', 'chat', 'digest'] },
  { pattern: /^(почт|имейл|емейл|письм|спам|инбокс|гмейл|imap|smtp|gmail|email)/, terms: ['email', 'gmail', 'imap', 'smtp', 'spam', 'inbox'] },

  // Cloud / Netlify / DB (all Russian declensions of netlify: "нетлифай", "нетлифае", "нетлифая")
  { pattern: /^(деплой|хостинг|нетлифа|netlify)/, terms: ['netlify', 'deploy', 'build', 'preview', 'toml'] },
  { pattern: /^(постгрес|миграц|индекс|блокиров|drizzle|неон|supabase|postgres|database)/, terms: ['postgres', 'postgresql', 'migrations', 'index', 'database', 'drizzle'] },
  { pattern: /^(honeypot|submissions)/, terms: ['netlify-forms', 'form', 'submissions', 'spam'] },
  { pattern: /^(invalidate|purge|cdn)$/, terms: ['netlify-caching', 'cache', 'cdn', 'edge', 'edge-functions'] },

  // Bio / Structural Biology
  { pattern: /^(белок|белк|протеин|фолдинг|pdb|cif|mmcif|uniprot|alphafold|pymol)/, terms: ['protein', 'structure', 'alphafold', 'pdb', 'pymol', 'uniprot', 'foldseek'] },
  { pattern: /^(последовательност|выравниван|консерватив|гомолог|fasta|clustal|msa|ncbi|blast)/, terms: ['sequence', 'fasta', 'msa', 'alignment', 'homologue', 'ncbi', 'blast', 'clustal'] },
  { pattern: /^(метаболи|reactome|string|interpro)/, terms: ['pathway', 'interaction', 'reactome', 'string', 'interpro', 'domain'] },

  // Reverse Engineering
  { pattern: /^(реверс|бинар|дизассемб|декомпил|прошивк|frida|ghidra|rizin|gdb)/, terms: ['reverse', 'binary', 'decompile', 'frida', 'rizin', 'rea', 'firmware'] },

  // Sourcing & UA Marketplaces (strict bounds: do NOT match "ценны" or "комфи юай" / ComfyUI)
  { pattern: /^(1688|таобао|алибаб|доставк|карго|meest|таможн|пошлин|смет)/, terms: ['1688', 'taobao', 'sourcing', 'meest', 'china', 'customs', 'landed'] },
  { pattern: /^(цена|цену|цены|цене|ценник|прайс|маркетплейс|розетк|хотлайн|алло|rozetka|hotline)/, terms: ['price', 'marketplace', 'retail', 'scraper', 'product', 'rozetka', 'prom'] },

  // Meta / tokens / skills / automation
  { pattern: /^(расход|квот|стоимост|сэконом|эконом|потрат|codeburn)/, terms: ['token', 'cost', 'usage', 'spend', 'codeburn'] },
  { pattern: /^(компакц|транскрип|декод|чат[аеу]?$)/, terms: ['history', 'conversation', 'decode', 'export', 'chat'] },
  { pattern: /^(скилл|skill|плагин|plugin)/, terms: ['skill', 'plugin'] },
  { pattern: /^(расписан|крон|понедельник|уведомл)/, terms: ['schedule', 'cron', 'automation', 'recurring'] },
];

export interface TokenExpansionGroup {
  sourceToken: string;
  candidates: Array<{ term: string; weight: number }>;
}

export function expandTokenGroups(tokens: string[]): TokenExpansionGroup[] {
  return tokens.map((t) => {
    const map = new Map<string, number>();
    map.set(t, 1.0);
    for (const rule of SYNONYM_RULES) {
      if (rule.pattern.test(t)) {
        for (const syn of rule.terms) {
          map.set(syn, Math.max(map.get(syn) ?? 0, 0.8));
        }
      }
    }
    return {
      sourceToken: t,
      candidates: Array.from(map.entries()).map(([term, weight]) => ({ term, weight })),
    };
  });
}

export function expandWithSynonyms(tokens: string[]): Array<{ term: string; weight: number }> {
  const weighted = new Map<string, number>();

  for (const t of tokens) {
    weighted.set(t, Math.max(weighted.get(t) ?? 0, 1.0));
    for (const rule of SYNONYM_RULES) {
      if (rule.pattern.test(t)) {
        for (const syn of rule.terms) {
          weighted.set(syn, Math.max(weighted.get(syn) ?? 0, 0.8));
        }
      }
    }
  }

  return Array.from(weighted.entries()).map(([term, weight]) => ({ term, weight }));
}
