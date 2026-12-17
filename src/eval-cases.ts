export interface EvalCase {
  id: string;
  category: 'explicit' | 'implicit' | 'disambiguation' | 'negative';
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

  // --- 2. Implicit / Paraphrased Intent without exact skill names (14 cases) ---
  {
    id: 'imp-secrets',
    category: 'implicit',
    query: 'Before pushing this branch, check if any API keys or tokens leaked into .env or commits',
    expectedAnyOf: ['gitleaks-scanner'],
    projectFiles: ['.env'],
    featuredInReadme: true,
  },
  {
    id: 'imp-cleantv',
    category: 'implicit',
    query: 'Remove ad-heavy launcher and manufacturer telemetry bloatware from my Xiaomi Android TV over Wi-Fi',
    expectedAnyOf: ['cleanyourtv'],
    featuredInReadme: true,
  },
  {
    id: 'imp-telegram',
    category: 'implicit',
    query: 'Pull recent messages from this Telegram channel and summarize a digest via MTProto',
    expectedAnyOf: ['telegram-manager'],
    featuredInReadme: true,
  },
  {
    id: 'imp-email',
    category: 'implicit',
    query: 'Clean up Gmail inbox newsletters and batch-delete spam over IMAP',
    expectedAnyOf: ['email-manager'],
  },
  {
    id: 'imp-debug',
    category: 'implicit',
    query: 'Worker process intermittently stalls with a race condition under load, isolate root cause',
    expectedAnyOf: ['debugger-auditor', 'diagnosing-bugs'],
    featuredInReadme: true,
  },
  {
    id: 'imp-sourcing',
    category: 'implicit',
    query: 'Calculate landed freight delivery costs with volumetric weight and customs VAT for cargo',
    expectedAnyOf: ['1688-sourcing-calc'],
    featuredInReadme: true,
  },
  {
    id: 'imp-prices',
    category: 'implicit',
    query: 'Compare electronics retail SKU prices, warranty tiers, and stock availability across marketplaces',
    expectedAnyOf: ['ua-product-search'],
  },
  {
    id: 'imp-animation',
    category: 'implicit',
    query: 'Analyze this card animation screen recording, extract easing curves, and recreate in GSAP',
    expectedAnyOf: ['analyze', 'recreate', 'motiscope-recreate', 'motiscope-analyze'],
  },
  {
    id: 'imp-reverse',
    category: 'implicit',
    query: 'Decompile this stripped binary and trace native calls dynamically using Frida',
    expectedAnyOf: ['reverse-engineer-anything'],
    featuredInReadme: true,
  },
  {
    id: 'imp-voiceover',
    category: 'implicit',
    query: 'Generate studio narrator voiceover narration track with pacing checks',
    expectedAnyOf: ['elevenlabs-remotion', 'fal-audio-generation'],
  },
  {
    id: 'imp-protein-msa',
    category: 'implicit',
    query: 'Run multiple sequence alignment on 20 protein FASTA families to spot conserved domains',
    expectedAnyOf: ['protein-sequence-msa'],
  },
  {
    id: 'imp-cost',
    category: 'implicit',
    query: 'Audit how many AI coding tokens and session spend I burned across IDE agents',
    expectedAnyOf: ['codeburn'],
  },
  {
    id: 'imp-history',
    category: 'implicit',
    query: 'Decode and export full agent session transcripts from local SQLite after compaction',
    expectedAnyOf: ['antigravity-history-decoder'],
  },
  {
    id: 'imp-skill-creator',
    category: 'implicit',
    query: 'Design, author, and validate a reusable SKILL.md agent package from scratch',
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
    query: 'Explain the difference between Promise.all and Promise.allSettled in JavaScript',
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
    query: 'Write an SQL LEFT JOIN query to find users with zero orders',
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
    query: 'How do I vertically and horizontally center a div using CSS Flexbox?',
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
    query: 'What is the conceptual difference between HTTP 401 and 403?',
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
    query: 'How do I publish container port 8080 to localhost in docker run?',
    expectedAnyOf: [],
  },
  {
    id: 'neg-ts-generic',
    category: 'negative',
    query: 'Explain TypeScript Pick<T, K> and Omit<T, K> utility types',
    expectedAnyOf: [],
  },
];
