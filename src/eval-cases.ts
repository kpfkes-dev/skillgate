export interface EvalCase {
  id: string;
  category: 'explicit' | 'implicit-ru' | 'disambiguation' | 'negative';
  query: string;
  /** Expected capability names (at least one must appear in top-K). Empty array = negative case (must match 0). */
  expectedAnyOf: string[];
  /** Optional workspace filenames to simulate project context. */
  projectFiles?: string[];
  /** Include in the 10-row README summary table. */
  featuredInReadme?: boolean;
}

export const DEFAULT_EVAL_CASES: EvalCase[] = [
  // --- 1. Explicit / Direct Intent (10 cases) ---
  {
    id: 'exp-gitleaks',
    category: 'explicit',
    query: 'Scan git history and staged files for leaked API keys using gitleaks',
    expectedAnyOf: ['gitleaks-scanner'],
    featuredInReadme: true,
  },
  {
    id: 'exp-ponytail',
    category: 'explicit',
    query: 'Use ponytail ultra mode to simplify this over-engineered module',
    expectedAnyOf: ['ponytail'],
    featuredInReadme: true,
  },
  {
    id: 'exp-youtube',
    category: 'explicit',
    query: 'Fetch transcript, chapters, and comments from this YouTube video URL',
    expectedAnyOf: ['youtube-analyzer'],
  },
  {
    id: 'exp-netlify-db',
    category: 'explicit',
    query: 'Set up Postgres database migrations with Drizzle on Netlify',
    expectedAnyOf: ['netlify-database'],
    projectFiles: ['netlify.toml'],
    featuredInReadme: true,
  },
  {
    id: 'exp-alphafold',
    category: 'explicit',
    query: 'Fetch AlphaFold predicted 3D structure and pLDDT confidence for UniProt P04637',
    expectedAnyOf: ['alphafold-database-fetch-and-analyze', 'uniprot-database'],
  },
  {
    id: 'exp-winui',
    category: 'explicit',
    query: 'Inspect native Windows app UI tree and click button by HWND',
    expectedAnyOf: ['win-ui-mcp'],
  },
  {
    id: 'exp-sast',
    category: 'explicit',
    query: 'Add CodeQL and Semgrep SAST scanning with SARIF upload to GitHub Actions',
    expectedAnyOf: ['integrating-sast-into-github-actions-pipeline'],
  },
  {
    id: 'exp-dast',
    category: 'explicit',
    query: 'Configure OWASP ZAP DAST baseline scan in CI pipeline',
    expectedAnyOf: ['integrating-dast-with-owasp-zap-in-pipeline'],
  },
  {
    id: 'exp-tdd',
    category: 'explicit',
    query: 'Build this feature test-first using red-green-refactor TDD',
    expectedAnyOf: ['tdd'],
  },
  {
    id: 'exp-archify',
    category: 'explicit',
    query: 'Create an interactive HTML/SVG system architecture diagram with pan and zoom',
    expectedAnyOf: ['archify'],
  },

  // --- 2. Implicit / Multilingual RU-UK without exact skill names (14 cases) ---
  {
    id: 'ru-secrets',
    category: 'implicit-ru',
    query: 'Глянь перед пушем, не утекли ли ключи и токены в .env или коммитах',
    expectedAnyOf: ['gitleaks-scanner'],
    projectFiles: ['.env'],
    featuredInReadme: true,
  },
  {
    id: 'ru-cleantv',
    category: 'implicit-ru',
    query: 'Удали рекламу и системный мусор с приставки Xiaomi Android TV по Wi-Fi',
    expectedAnyOf: ['cleanyourtv'],
    featuredInReadme: true,
  },
  {
    id: 'ru-telegram',
    category: 'implicit-ru',
    query: 'Вытащи последние сообщения из канала в телеграме и сделай дайджест',
    expectedAnyOf: ['telegram-manager'],
    featuredInReadme: true,
  },
  {
    id: 'ru-email',
    category: 'implicit-ru',
    query: 'Почисти входящие письма на гмейле от рассылок и спама через IMAP',
    expectedAnyOf: ['email-manager'],
  },
  {
    id: 'ru-debug',
    category: 'implicit-ru',
    query: 'Процесс периодически зависает и ловит race condition, найди корневую причину',
    expectedAnyOf: ['debugger-auditor', 'diagnosing-bugs'],
    featuredInReadme: true,
  },
  {
    id: 'ru-1688',
    category: 'implicit-ru',
    query: 'Посчитай полную смету доставки партии товара с 1688 в Украину через Meest с таможней',
    expectedAnyOf: ['1688-sourcing-calc'],
    featuredInReadme: true,
  },
  {
    id: 'ru-ua-prices',
    category: 'implicit-ru',
    query: 'Сравни цены на роутер на Розетке, Проме и Хотлайне',
    expectedAnyOf: ['ua-product-search'],
  },
  {
    id: 'ru-animation',
    category: 'implicit-ru',
    query: 'У меня есть запись экрана с анимацией карточки, разбери тайминги и сделай так же в CSS/GSAP',
    expectedAnyOf: ['analyze', 'recreate', 'motiscope-recreate', 'motiscope-analyze'],
  },
  {
    id: 'ru-reverse',
    category: 'implicit-ru',
    query: 'Нужно декомпилировать бинарник и отследить нативные вызовы через Frida',
    expectedAnyOf: ['reverse-engineer-anything'],
    featuredInReadme: true,
  },
  {
    id: 'ru-voiceover',
    category: 'implicit-ru',
    query: 'Сгенерируй качественную озвучку диктором для рекламного ролика',
    expectedAnyOf: ['elevenlabs-remotion', 'fal-audio-generation'],
  },
  {
    id: 'ru-protein-msa',
    category: 'implicit-ru',
    query: 'Выровняй 20 белковых последовательностей чтобы проверить консервативность домена',
    expectedAnyOf: ['protein-sequence-msa'],
  },
  {
    id: 'ru-cost',
    category: 'implicit-ru',
    query: 'Посчитай расход токенов и стоимость сессий в моих AI-агентах',
    expectedAnyOf: ['codeburn'],
  },
  {
    id: 'ru-history',
    category: 'implicit-ru',
    query: 'Восстанови и экспортируй всю историю диалога из базы sqlite после компакции',
    expectedAnyOf: ['antigravity-history-decoder'],
  },
  {
    id: 'ru-skill-creator',
    category: 'implicit-ru',
    query: 'Спроектируй, напиши и провалидируй новый скилл с нуля',
    expectedAnyOf: ['skill-creator'],
  },

  // --- 3. Disambiguation among overlapping skills (8 cases) ---
  {
    id: 'dis-agentshield-vs-gitleaks',
    category: 'disambiguation',
    query: 'Audit MCP server config and AI agent skills for prompt injection vulnerabilities',
    expectedAnyOf: ['agentshield'],
  },
  {
    id: 'dis-netlify-edge-vs-func',
    category: 'disambiguation',
    query: 'Block visitors by country and rewrite geolocation headers at the edge in Deno',
    expectedAnyOf: ['netlify-edge-functions'],
    projectFiles: ['netlify.toml'],
  },
  {
    id: 'dis-netlify-blobs-vs-db',
    category: 'disambiguation',
    query: 'Store uploaded user avatar images as unstructured object blobs without Postgres',
    expectedAnyOf: ['netlify-blobs'],
  },
  {
    id: 'dis-pymol-vs-foldseek',
    category: 'disambiguation',
    query: 'Search a local .pdb coordinate file against PDB and AlphaFold for structurally similar proteins',
    expectedAnyOf: ['foldseek-structural-search'],
    projectFiles: ['target.pdb'],
  },
  {
    id: 'dis-pymol-render',
    category: 'disambiguation',
    query: 'Render protein active site residues and color by B-factor in PyMOL',
    expectedAnyOf: ['pymol'],
  },
  {
    id: 'dis-kling-video-vs-image',
    category: 'disambiguation',
    query: 'Prepare HDR text-to-video storyboard settings in Kling AI',
    expectedAnyOf: ['kling-ai-generate-video', 'kling-ai'],
  },
  {
    id: 'dis-yt-vs-watch',
    category: 'disambiguation',
    query: 'Download local mp4 video, run offline Whisper transcription and OCR on deduped frames',
    expectedAnyOf: ['watch'],
  },
  {
    id: 'dis-code-review-vs-ponytail',
    category: 'disambiguation',
    query: 'Review branch changes since main against coding standards and original spec',
    expectedAnyOf: ['code-review'],
  },

  // --- 4. Negative / Zero-skill cases (10 cases — MUST return 0 matches!) ---
  {
    id: 'neg-promise-all',
    category: 'negative',
    query: 'Объясни разницу между Promise.all и Promise.allSettled в JavaScript',
    expectedAnyOf: [],
    featuredInReadme: true,
  },
  {
    id: 'neg-rust-mutex',
    category: 'negative',
    query: 'What is the difference between Mutex and RwLock in Rust?',
    expectedAnyOf: [],
  },
  {
    id: 'neg-sql-join',
    category: 'negative',
    query: 'Напиши SQL-запрос с LEFT JOIN чтобы найти пользователей без заказов',
    expectedAnyOf: [],
  },
  {
    id: 'neg-git-rebase',
    category: 'negative',
    query: 'How do I squash the last 3 commits with git rebase -i?',
    expectedAnyOf: [],
  },
  {
    id: 'neg-css-grid',
    category: 'negative',
    query: 'Как отцентрировать div по вертикали и горизонтали через CSS Flexbox?',
    expectedAnyOf: [],
  },
  {
    id: 'neg-python-dict',
    category: 'negative',
    query: 'Sort a Python list of dicts by timestamp descending',
    expectedAnyOf: [],
  },
  {
    id: 'neg-http-status',
    category: 'negative',
    query: 'В чём разница между HTTP 401 и 403?',
    expectedAnyOf: [],
  },
  {
    id: 'neg-regex-email',
    category: 'negative',
    query: 'Write a simple regex to match ISO-8601 dates like 2026-12-17',
    expectedAnyOf: [],
  },
  {
    id: 'neg-docker-port',
    category: 'negative',
    query: 'Как пробросить порт 8080 контейнера наружу в docker run?',
    expectedAnyOf: [],
  },
  {
    id: 'neg-ts-generic',
    category: 'negative',
    query: 'Explain TypeScript Pick<T, K> and Omit<T, K> utility types',
    expectedAnyOf: [],
  },
];
