import path from 'node:path';
import { expandWithSynonyms } from './synonyms.js';
import { STATIC_GATEWAY_OVERHEAD_TOKENS } from './tokens.js';
import type { CapabilityDomain, CapabilityEntry, CapabilityIndex, RouteMatch, RouteOptions, RouteResult } from './types.js';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'to', 'of', 'in', 'on', 'at', 'for', 'from',
  'by', 'with', 'as', 'or', 'and', 'not', 'but', 'if', 'then', 'this', 'that', 'these', 'those', 'it', 'its', 'use',
  'when', 'user', 'asks', 'want', 'wants', 'need', 'needs', 'can', 'will', 'how', 'what', 'why', 'where', 'which',
  'do', 'does', 'did', 'have', 'has', 'had', 'you', 'your', 'my', 'our', 'their', 'about', 'into', 'over', 'after',
  'explain', 'difference', 'between', 'write', 'simple', 'using', 'without', 'last', 'since',
  // RU / UK stopwords
  'и', 'в', 'во', 'на', 'с', 'со', 'к', 'по', 'из', 'у', 'о', 'об', 'от', 'до', 'за', 'для', 'не', 'ни', 'но',
  'а', 'или', 'что', 'как', 'где', 'когда', 'почему', 'зачем', 'кто', 'это', 'то', 'все', 'всё', 'мне', 'мой',
  'моя', 'мои', 'наш', 'ты', 'вы', 'он', 'она', 'они', 'быть', 'есть', 'будет', 'надо', 'нужно', 'можно',
  'пожалуйста', 'сделай', 'помоги', 'проверь', 'покажи', 'найди', 'объясни', 'расскажи', 'напиши', 'скажи',
  'такое', 'какая', 'какой', 'какие', 'разница', 'между', 'привет', 'слушай', 'просто', 'тут', 'там', 'уже',
  'чтобы', 'перед', 'через', 'всей', 'всю', 'та', 'і', 'й', 'що', 'як', 'де', 'коли', 'чому', 'це', 'чи',
]);

/**
 * Common programming/CLI words that appear in generic questions (e.g. "how to squash git commits")
 * and must NOT trigger specialized security/deploy skills on their own.
 */
const GENERIC_TECH_TERMS = new Set([
  'git', 'code', 'file', 'files', 'error', 'function', 'functions', 'api', 'http', 'sql', 'rust', 'python',
  'javascript', 'typescript', 'css', 'html', 'docker', 'port', 'regex', 'list', 'sort', 'json', 'app',
  'server', 'build', 'run', 'check', 'create', 'make', 'data', 'text', 'user', 'query', 'string', 'type',
]);

const COMPOUND_TECH_WORDS = /\b(javascript|typescript|coffeescript|actionscript|youtube|github|gitlab|bitbucket|postgresql|postgre|graphql|openapi|devtools|wordpress|powerpoint|stackoverflow|duckdb|clickhouse|tailwind|nextjs|nuxtjs|sveltekit|solidstart|macos|iphones?)\b/gi;

export function tokenizeRaw(text: string): string[] {
  if (!text) return [];
  const uncamel = text.replace(/([a-z])([A-Z])/g, (full, a: string, b: string, offset: number, src: string) => {
    // Keep well-known brand/language compounds intact so "JavaScript" doesn't become "Java" + "Script".
    const sliceStart = Math.max(0, offset - 12);
    const sliceEnd = Math.min(src.length, offset + 16);
    const window = src.slice(sliceStart, sliceEnd);
    if (COMPOUND_TECH_WORDS.test(window)) {
      COMPOUND_TECH_WORDS.lastIndex = 0;
      return full;
    }
    COMPOUND_TECH_WORDS.lastIndex = 0;
    return `${a} ${b}`;
  });
  return uncamel
    .toLowerCase()
    .split(/[^a-z0-9\u0400-\u04FF]+/i)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function tokenize(text: string): string[] {
  return tokenizeRaw(text).map(stemLight);
}

function stemLight(token: string): string {
  if (/^[a-z]+$/.test(token) && token.length > 4) {
    if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
    if (token.endsWith('ies') && token.length > 5) return token.slice(0, -3) + 'y';
    if (token.endsWith('es') && token.length > 4 && !token.endsWith('ss')) return token.slice(0, -2);
    if (token.endsWith('s') && !token.endsWith('ss') && !token.endsWith('us')) return token.slice(0, -1);
  }
  if (/^[\u0400-\u04FF]+$/.test(token) && token.length > 5) {
    return token.slice(0, Math.max(4, token.length - 2));
  }
  return token;
}

interface CompiledDoc {
  entry: CapabilityEntry;
  tf: Map<string, number>;
  docLen: number;
  nameNormalized: string;
  nameTokens: Set<string>;
}

export class CapabilityRouter {
  private docs: CompiledDoc[] = [];
  private df = new Map<string, number>();
  private avgDocLen = 1;
  private index: CapabilityIndex;

  constructor(index: CapabilityIndex) {
    this.index = index;
    this.compile();
  }

  private compile(): void {
    let totalLen = 0;
    this.docs = [];
    this.df.clear();

    for (const entry of this.index.entries) {
      const tf = new Map<string, number>();
      const addWeighted = (text: string, weight: number): void => {
        for (const tok of tokenize(text)) {
          tf.set(tok, (tf.get(tok) ?? 0) + weight);
        }
      };

      addWeighted(entry.name.replace(/[-_]/g, ' '), 4.5);
      addWeighted(entry.triggers.join(' '), 3.5);
      addWeighted(entry.domain.replace(/-/g, ' '), 1.0);
      addWeighted(entry.description, 2.2);
      addWeighted(entry.body.slice(0, 900), 0.45);

      let docLen = 0;
      for (const [term, count] of tf.entries()) {
        docLen += count;
        this.df.set(term, (this.df.get(term) ?? 0) + 1);
      }

      totalLen += docLen;
      this.docs.push({
        entry,
        tf,
        docLen: Math.max(1, docLen),
        nameNormalized: entry.name.toLowerCase(),
        nameTokens: new Set(tokenize(entry.name)),
      });
    }

    this.avgDocLen = this.docs.length > 0 ? totalLen / this.docs.length : 1;
  }

  public getIndex(): CapabilityIndex {
    return this.index;
  }

  public renderCatalog(): string {
    const byDomain = new Map<CapabilityDomain, string[]>();
    for (const d of this.docs) {
      const list = byDomain.get(d.entry.domain) ?? [];
      list.push(d.entry.name);
      byDomain.set(d.entry.domain, list);
    }

    const lines: string[] = [
      `SkillGate Registry (${this.docs.length} capabilities; call skillgate_route before domain work):`,
    ];
    for (const [domain, names] of Array.from(byDomain.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
      const preview = names.slice(0, 8).join(', ');
      const suffix = names.length > 8 ? ` (+${names.length - 8} more)` : '';
      lines.push(`- ${domain}: ${preview}${suffix}`);
    }
    return lines.join('\n');
  }

  public getByName(name: string): CapabilityEntry | undefined {
    const needle = name.toLowerCase();
    return this.index.entries.find((e) => e.name.toLowerCase() === needle || e.id.toLowerCase() === needle);
  }

  public route(query: string, options: RouteOptions = {}): RouteResult {
    const start = performance.now();
    const N = Math.max(1, this.docs.length);
    const adaptiveMinScore = options.minScore ?? Number((3.2 + Math.log2(Math.max(2, N)) * 1.15).toFixed(2));
    const maxResults = options.maxResults ?? 3;
    const maxTokens = options.maxTokens ?? 2600;
    const kindsSet = options.kinds ? new Set(options.kinds) : null;
    const includePinned = options.includePinned ?? false;

    const rawQueryTokens = tokenizeRaw(query);
    const baseTokens = rawQueryTokens.map(stemLight);
    const queryLower = query.toLowerCase();
    // Run synonym expansion on raw lowercase tokens before light suffix stripping, then stem expanded terms.
    const expandedRaw = expandWithSynonyms(rawQueryTokens);
    const expandedMap = new Map<string, number>();
    for (const item of expandedRaw) {
      const stemmed = stemLight(item.term);
      expandedMap.set(stemmed, Math.max(expandedMap.get(stemmed) ?? 0, item.weight));
      expandedMap.set(item.term, Math.max(expandedMap.get(item.term) ?? 0, item.weight));
    }
    const expanded = Array.from(expandedMap.entries()).map(([term, weight]) => ({ term, weight }));

    const workspaceDomains = detectWorkspaceDomains(options.projectFiles ?? []);
    const k1 = 1.4;
    const b = 0.55;

    const scored: RouteMatch[] = [];

    for (const doc of this.docs) {
      if (kindsSet && !kindsSet.has(doc.entry.kind)) continue;
      if (doc.entry.pinned && !includePinned) continue;

      let bm25 = 0;
      let specificHits = 0;
      const matchedTerms: string[] = [];

      for (const { term, weight } of expanded) {
        const freq = doc.tf.get(term) ?? 0;
        if (freq <= 0) continue;

        const isGeneric = GENERIC_TECH_TERMS.has(term);
        const termWeight = isGeneric ? weight * 0.25 : weight;

        const df = this.df.get(term) ?? 0;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        const norm = freq * (k1 + 1) / (freq + k1 * (1 - b + b * (doc.docLen / this.avgDocLen)));
        bm25 += idf * norm * termWeight;
        matchedTerms.push(term);
        if (!isGeneric) specificHits++;
      }

      if (bm25 === 0) continue;

      let bonus = 0;
      let reason = 'bm25';

      // Exact capability name mention in prompt (word boundary aware)
      if (doc.nameNormalized.length >= 3 && hasWholePhrase(queryLower, doc.nameNormalized)) {
        bonus += 16.0;
        specificHits += 2;
        reason = 'exact-name';
      } else if (doc.nameTokens.size > 0) {
        const nameHits = baseTokens.filter((t) => doc.nameTokens.has(t)).length;
        if (nameHits > 0 && nameHits === doc.nameTokens.size) {
          bonus += 12.0;
          specificHits += 2;
          reason = 'name-tokens';
        }
      }

      // Direct trigger phrase match
      for (const trig of doc.entry.triggers) {
        if (trig.length >= 4 && queryLower.includes(trig)) {
          bonus += 7.0;
          specificHits += 1;
          reason = 'trigger-phrase';
          break;
        }
      }

      // Workspace domain boost ONLY if there is already a real non-generic lexical signal
      if (specificHits >= 1 && workspaceDomains.has(doc.entry.domain)) {
        bonus += 2.0;
      }

      const kindMultiplier = doc.entry.kind === 'rule' ? 0.8 : 1.0;
      const finalScore = (bm25 + bonus) * kindMultiplier;

      // Require >= 2 specific term hits (or exact name/trigger) AND score >= adaptiveMinScore
      // so isolated generic keywords ("git", "sql", "docker") never trigger false positives.
      if (specificHits >= 2 && finalScore >= adaptiveMinScore) {
        scored.push({
          entry: doc.entry,
          score: Number(finalScore.toFixed(2)),
          matchedTerms: Array.from(new Set(matchedTerms)),
          reason,
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);

    const selected: RouteMatch[] = [];
    const topScore = scored[0]?.score ?? 0;
    let payloadTokens = 0;

    for (const candidate of scored) {
      if (selected.length >= maxResults) break;
      if (selected.length > 0 && candidate.score < topScore * 0.5) break;

      const entryCost = candidate.entry.tokensFull;
      if (selected.length > 0 && payloadTokens + entryCost > maxTokens) continue;

      selected.push(candidate);
      payloadTokens += entryCost;
    }

    const pinned = includePinned ? this.index.entries.filter((e) => e.pinned) : [];
    const pinnedTokens = pinned.reduce((acc, e) => acc + e.tokensPromptHeader, 0);

    const baselineTokens = this.index.baselineTotalTokens;
    const routedTokens = STATIC_GATEWAY_OVERHEAD_TOKENS + pinnedTokens + payloadTokens;
    const savedTokens = Math.max(0, baselineTokens - routedTokens);
    const savedPct = baselineTokens > 0 ? Number(((savedTokens / baselineTokens) * 100).toFixed(1)) : 0;
    const latencyMs = Number((performance.now() - start).toFixed(2));

    return {
      query,
      matches: selected,
      pinned,
      baselineTokens,
      routedTokens,
      savedTokens,
      savedPct,
      latencyMs,
    };
  }
}

function hasWholePhrase(haystack: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(haystack);
}

function detectWorkspaceDomains(files: string[]): Set<CapabilityDomain> {
  const domains = new Set<CapabilityDomain>();
  for (const f of files) {
    const base = path.basename(f).toLowerCase();
    if (base === 'netlify.toml' || base === '_redirects' || base === '_headers') domains.add('cloud-deploy');
    if (base.endsWith('.pdb') || base.endsWith('.cif') || base.endsWith('.mmcif') || base.endsWith('.fasta')) domains.add('bio-science');
    if (base === 'androidmanifest.xml' || base.endsWith('.apk')) domains.add('mobile-android');
    if (base.endsWith('.exe') || base.endsWith('.dll') || base.endsWith('.so') || base.endsWith('.elf')) domains.add('reverse-eng');
    if (base === '.env' || base === '.gitleaks.toml') domains.add('security');
  }
  return domains;
}
