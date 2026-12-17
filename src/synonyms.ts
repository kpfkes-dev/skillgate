/**
 * Lightweight deterministic cross-lingual (RU/UK -> EN) and technical synonym expansion.
 * Carefully avoids false prefix collisions (e.g. "prom" vs "promise", "ads" vs "video ads").
 */
export interface SynonymRule {
  pattern: RegExp;
  terms: string[];
}

export const SYNONYM_RULES: SynonymRule[] = [
  // Security & Secrets
  { pattern: /^(утеч|утек|секрет|парол|креденш|ключ|leak|secret|credential|gitleaks)/, terms: ['secret', 'leak', 'credential', 'gitleaks', 'env'] },
  { pattern: /^(уязвим|пентест|взлом|аудит|безопасн|хакинг|cve|pentest|vuln|security)/, terms: ['security', 'pentest', 'vulnerability', 'cve', 'audit', 'semgrep', 'owasp', 'trivy'] },
  { pattern: /^(малвар|вирус|песочниц|ioc|фишинг|malware|sandbox)/, terms: ['malware', 'sandbox', 'ioc', 'enrichment', 'pipeline'] },
  { pattern: /^(sast|dast|zap|codeql|semgrep)$/, terms: ['sast', 'dast', 'zap', 'semgrep', 'pipeline', 'github'] },
  { pattern: /^(guardrail|джейлбрейк|инъекц)/, terms: ['guardrails', 'llm', 'llama', 'nemo'] },
  { pattern: /^(корс|cors|префлайт|preflight)/, terms: ['cors', 'preflight', 'origin', 'options', 'credentials'] },

  // Code quality, review, debugging, memory, TDD
  { pattern: /^(ревью|ревю|упрост|оверинжинир|лишн|зайв|yagni|simplify|bloat)/, terms: ['review', 'simplify', 'yagni', 'ponytail', 'over-engineering'] },
  { pattern: /^(баг|отлад|зависа|падает|умира|краш|рейс|дедлок|debug|diagnos|crash|stall|race)/, terms: ['debug', 'diagnose', 'bug', 'root-cause', 'debugger', 'deadlock'] },
  { pattern: /^(памят|хип|утеч.*пам|oom|137|heap|memory)/, terms: ['memory', 'heap', 'leak', 'oomkilled', 'profiler'] },
  { pattern: /^(докер|контейнер|образ|docker|container)/, terms: ['docker', 'container', 'image'] },
  { pattern: /^(кубер|под|поды|k8s|kubernetes)/, terms: ['kubernetes', 'k8s', 'pod', 'oomkilled'] },
  { pattern: /^(тдд|tdd|red-green)$/, terms: ['tdd', 'test', 'integration', 'refactor'] },
  { pattern: /^(раст|tokio|токио|асинхрон)/, terms: ['rust', 'tokio', 'async', 'deadlock'] },

  // Diagrams & UI
  { pattern: /^(диаграмм|схем|блок-схем|тополог|flowchart|diagram)/, terms: ['diagram', 'architecture', 'archify', 'svg', 'flow'] },
  { pattern: /^(дизайн|лендинг|вёрстк|верстк|hallmark)/, terms: ['design', 'website', 'ui', 'hallmark', 'layout'] },
  { pattern: /^(окн|десктоп|скриншот|uia|hwnd|aida|hwinfo)/, terms: ['windows', 'win-ui', 'desktop', 'uia', 'hwnd', 'ocr'] },

  // Video, Audio, Media, YouTube
  { pattern: /^(ютуб|youtube|субтитр|транскрип)/, terms: ['youtube', 'transcript', 'subtitles', 'chapters', 'analyzer'] },
  { pattern: /^(видео|ролик|клип|фильм|раскадров|монтаж|shorts|reels|tiktok)/, terms: ['video', 'clip', 'storyboard', 'reels', 'compositing', 'fal', 'kling'] },
  { pattern: /^(анимац|motion|easing|lottie|framer|gsap)/, terms: ['animation', 'motion', 'motiscope', 'recreate', 'gsap', 'framer'] },
  { pattern: /^(озвуч|голос|voice|tts|дикц|elevenlabs|аудио)/, terms: ['voiceover', 'audio', 'tts', 'elevenlabs', 'speech'] },
  { pattern: /^(персонаж|референс|character)/, terms: ['character', 'reference', 'sheet', 'design'] },

  // Android / TV / Mobile
  { pattern: /^(телик|телевизор|приставк|debloat|xiaomi|tcl|hisense|cleanyourtv)/, terms: ['android', 'tv', 'debloat', 'ads', 'cleanyourtv', 'adb', 'launcher'] },
  { pattern: /^(андроид|эмулятор|avd|apk|adb|compose)/, terms: ['android', 'adb', 'avd', 'compose', 'preview', 'device'] },

  // Comms: Telegram & Email
  { pattern: /^(телеграм|телега|канал|дайджест|telethon|mtproto|telegram)/, terms: ['telegram', 'mtproto', 'telethon', 'chat', 'channel', 'digest'] },
  { pattern: /^(почт|имейл|емейл|письм|спам|инбокс|гмейл|imap|smtp|gmail|email)/, terms: ['email', 'gmail', 'imap', 'smtp', 'spam', 'inbox'] },

  // Cloud / Netlify / DB
  { pattern: /^(деплой|хостинг|нетлифай|netlify)/, terms: ['netlify', 'deploy', 'build', 'preview', 'toml'] },
  { pattern: /^(постгрес|миграц|индекс|таблиц|блокиров|drizzle|неон|supabase|postgres|database)/, terms: ['postgres', 'postgresql', 'migrations', 'index', 'database', 'drizzle'] },
  { pattern: /^(honeypot|submissions)/, terms: ['netlify-forms', 'form', 'submissions', 'spam'] },
  { pattern: /^(invalidate|purge|cdn)$/, terms: ['netlify-caching', 'cache', 'cdn', 'edge', 'edge-functions'] },

  // Bio / Structural Biology
  { pattern: /^(белок|белк|протеин|фолдинг|pdb|cif|mmcif|uniprot|alphafold|pymol)/, terms: ['protein', 'structure', 'alphafold', 'pdb', 'pymol', 'uniprot', 'foldseek'] },
  { pattern: /^(последовательност|выравниван|консерватив|гомолог|fasta|clustal|msa|ncbi|blast)/, terms: ['sequence', 'fasta', 'msa', 'alignment', 'homologue', 'ncbi', 'blast', 'clustal'] },
  { pattern: /^(метаболи|reactome|string|interpro)/, terms: ['pathway', 'interaction', 'reactome', 'string', 'interpro', 'domain'] },

  // Reverse Engineering
  { pattern: /^(реверс|бинар|дизассемб|декомпил|прошивк|frida|ghidra|rizin|gdb)/, terms: ['reverse', 'binary', 'decompile', 'frida', 'rizin', 'rea', 'firmware'] },

  // Sourcing & UA Marketplaces (strict bounds: do NOT match "promise"!)
  { pattern: /^(1688|таобао|алибаб|доставк|карго|meest|таможн|пошлин|смет)/, terms: ['1688', 'taobao', 'sourcing', 'meest', 'china', 'customs', 'landed'] },
  { pattern: /^(цен|прайс|маркетплейс|розетк|хотлайн|алло|комфи|rozetka|hotline)/, terms: ['price', 'marketplace', 'retail', 'scraper', 'product', 'rozetka', 'prom'] },

  // Antigravity meta / tokens / skills / automation
  { pattern: /^(расход|квот|стоимост|сэконом|эконом|потрат|токен|сесси|codeburn)/, terms: ['token', 'cost', 'usage', 'spend', 'codeburn'] },
  { pattern: /^(истор|компакц|антигравит)/, terms: ['history', 'conversation', 'decode', 'export', 'antigravity-history-decoder'] },
  { pattern: /^(скилл|skill|плагин|plugin)/, terms: ['skill-creator', 'skill', 'creator', 'architect', 'validate'] },
  { pattern: /^(расписан|крон|понедельник|уведомл)/, terms: ['schedule', 'cron', 'automation', 'recurring'] },
];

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
