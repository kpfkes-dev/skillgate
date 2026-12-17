/**
 * Lightweight deterministic technical synonym and CLI shorthand expansion.
 * Strictly avoids broad collisions or coupling to any regional language.
 */
export interface SynonymRule {
  pattern: RegExp;
  terms: string[];
}

export const SYNONYM_RULES: SynonymRule[] = [
  // Security & Secrets
  { pattern: /^(secret|secrets|credential|credentials|leaked|leak|gitleaks|apikey|apikeys)$/, terms: ['secret', 'leak', 'credential', 'gitleaks', 'env'] },
  { pattern: /^(vuln|vulns|vulnerability|pentest|pentesting|cve|cves|sec|security)$/, terms: ['security', 'pentest', 'vulnerability', 'cve', 'audit', 'semgrep', 'owasp', 'trivy'] },
  { pattern: /^(malware|sandbox|ioc|iocs|phishing)$/, terms: ['malware', 'sandbox', 'ioc', 'enrichment', 'pipeline'] },
  { pattern: /^(sast|dast|zap|codeql|semgrep)$/, terms: ['sast', 'dast', 'zap', 'semgrep', 'pipeline', 'github'] },
  { pattern: /^(guardrail|guardrails|jailbreak|injection)$/, terms: ['guardrails', 'llm', 'llama', 'nemo'] },
  { pattern: /^(cors|preflight)$/, terms: ['cors', 'preflight', 'origin', 'options', 'credentials'] },

  // Code quality, debugging, runtime, memory
  { pattern: /^(yagni|simplify|bloat|overengineered|overengineering)$/, terms: ['review', 'simplify', 'yagni', 'over-engineering'] },
  { pattern: /^(dbg|debug|debugging|diagnose|crash|crashes|stall|stalls|hang|hanging|freeze|freezing|deadlock|regression)$/, terms: ['debug', 'diagnose', 'bug', 'root-cause', 'debugger', 'deadlock'] },
  { pattern: /^(oom|oomkilled|137|heap|rss|leak|leaks)$/, terms: ['memory', 'heap', 'leak', 'oomkilled', 'profiler'] },
  { pattern: /^(docker|container|containers|dockerfile)$/, terms: ['docker', 'container', 'image'] },
  { pattern: /^(k8s|kube|kubectl|pod|pods|kubernetes)$/, terms: ['kubernetes', 'k8s', 'pod', 'oomkilled'] },
  { pattern: /^(tdd|red-green)$/, terms: ['tdd', 'test', 'integration', 'refactor'] },
  { pattern: /^(tokio|async|await)$/, terms: ['rust', 'tokio', 'async', 'deadlock'] },

  // Diagrams & UI
  { pattern: /^(diagram|diagrams|flowchart|topology)$/, terms: ['diagram', 'architecture', 'svg', 'flow'] },
  { pattern: /^(hwnd|uia|desktop|automation|ocr)$/, terms: ['windows', 'win-ui', 'desktop', 'uia', 'hwnd', 'ocr'] },

  // Video, Audio, Media, YouTube
  { pattern: /^(yt|youtu|youtube|transcript|captions|subtitles)$/, terms: ['youtube', 'transcript', 'subtitles', 'chapters', 'analyzer'] },
  { pattern: /^(storyboard|reels|shorts|tiktok|compositing)$/, terms: ['video', 'clip', 'storyboard', 'reels', 'compositing', 'ffmpeg'] },
  { pattern: /^(easing|lottie|framer|gsap|keyframes)$/, terms: ['animation', 'motion', 'recreate', 'gsap', 'framer'] },
  { pattern: /^(voiceover|narration|tts|elevenlabs)$/, terms: ['voiceover', 'audio', 'tts', 'elevenlabs', 'speech'] },

  // Android / TV / Mobile
  { pattern: /^(tv|debloat|bloatware|xiaomi|tcl|hisense|launcher)$/, terms: ['android', 'tv', 'debloat', 'ads', 'adb', 'launcher'] },
  { pattern: /^(android|emulator|avd|apk|adb|compose)$/, terms: ['android', 'adb', 'avd', 'compose', 'preview', 'device'] },

  // Comms: Telegram & Email
  { pattern: /^(tg|telegram|telethon|mtproto)$/, terms: ['telegram', 'mtproto', 'telethon', 'digest'] },
  { pattern: /^(imap|smtp|gmail|inbox|newsletter|newsletters)$/, terms: ['email', 'gmail', 'imap', 'smtp', 'spam', 'inbox'] },

  // Cloud / Edge / DB
  { pattern: /^(netlify|toml|preview)$/, terms: ['netlify', 'deploy', 'build', 'preview', 'toml'] },
  { pattern: /^(pg|psql|postgres|postgresql|migrations|drizzle|prisma)$/, terms: ['postgres', 'postgresql', 'migrations', 'index', 'database', 'drizzle'] },
  { pattern: /^(tf|terraform)$/, terms: ['terraform', 'state', 'plan', 'hcl'] },

  // Bio / Structural Biology
  { pattern: /^(protein|proteins|folding|pdb|cif|mmcif|uniprot|alphafold|pymol|residues)$/, terms: ['protein', 'structure', 'alphafold', 'pdb', 'pymol', 'uniprot', 'foldseek'] },
  { pattern: /^(fasta|clustal|msa|ncbi|blast|homolog|homologue)$/, terms: ['sequence', 'fasta', 'msa', 'alignment', 'homologue', 'ncbi', 'blast', 'clustal'] },
  { pattern: /^(reactome|string|interpro|pfam)$/, terms: ['pathway', 'interaction', 'reactome', 'string', 'interpro', 'domain'] },

  // Reverse Engineering
  { pattern: /^(rev|reversing|binary|disassembly|decompile|firmware|frida|ghidra|rizin|gdb|xrefs)$/, terms: ['reverse', 'binary', 'decompile', 'frida', 'rizin', 'rea', 'firmware'] },

  // Meta / token cost / sourcing / automation
  { pattern: /^(spend|burn|burned|usage|tokens|cost|codeburn)$/, terms: ['token', 'cost', 'usage', 'spend', 'codeburn'] },
  { pattern: /^(compaction|sqlite|transcripts|export)$/, terms: ['history', 'conversation', 'decode', 'export', 'sqlite'] },
  { pattern: /^(cron|recurring|schedule)$/, terms: ['schedule', 'cron', 'automation', 'recurring'] },
  { pattern: /^(cargo|customs|freight|volumetric|landed)$/, terms: ['sourcing', 'cargo', 'customs', 'freight', 'landed'] },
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
