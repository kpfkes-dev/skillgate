export interface ParsedMarkdown {
  frontmatter: Record<string, string | string[] | boolean>;
  body: string;
}

/**
 * Parses YAML-like frontmatter used in SKILL.md, agents/*.md, and rules/*.md
 * without pulling in a YAML dependency.
 */
export function parseMarkdownFrontmatter(raw: string): ParsedMarkdown {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { frontmatter: {}, body: normalized.trim() };
  }

  const endIdx = normalized.indexOf('\n---\n', 4);
  const altEndIdx = endIdx === -1 ? normalized.indexOf('\n---', 4) : endIdx;
  if (altEndIdx === -1) {
    return { frontmatter: {}, body: normalized.trim() };
  }

  const fmBlock = normalized.slice(4, altEndIdx);
  const afterFence = normalized.slice(altEndIdx + 4).replace(/^---\n?/, '').trim();
  const frontmatter: Record<string, string | string[] | boolean> = {};

  const lines = fmBlock.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const match = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!match) {
      i++;
      continue;
    }

    const key = match[1].trim();
    let val = match[2].trim();

    // Folded (>) or literal (|) multiline scalar
    if (val === '>' || val === '|') {
      const folded: string[] = [];
      i++;
      while (i < lines.length && (/^\s+/.test(lines[i]) || lines[i].trim() === '')) {
        folded.push(lines[i].trim());
        i++;
      }
      frontmatter[key] = folded.filter(Boolean).join(val === '>' ? ' ' : '\n').trim();
      continue;
    }

    // Multiline YAML list
    if (val === '' && i + 1 < lines.length && /^\s*-\s+/.test(lines[i + 1])) {
      const items: string[] = [];
      i++;
      while (i < lines.length && /^\s*-\s+(.*)$/.test(lines[i])) {
        const itemMatch = lines[i].match(/^\s*-\s+(.*)$/);
        if (itemMatch) items.push(stripQuotes(itemMatch[1].trim()));
        i++;
      }
      frontmatter[key] = items;
      continue;
    }

    // Inline bracket array [a, b, c]
    if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      frontmatter[key] = inner
        ? inner.split(',').map((s) => stripQuotes(s.trim())).filter(Boolean)
        : [];
      i++;
      continue;
    }

    val = stripQuotes(val);
    if (val === 'true') frontmatter[key] = true;
    else if (val === 'false') frontmatter[key] = false;
    else frontmatter[key] = val;
    i++;
  }

  return { frontmatter, body: afterFence };
}

function stripQuotes(s: string): string {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

export function extractFirstHeadingOrSummary(body: string): string {
  const lines = body
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('```'));

  const heading = lines.find((l) => l.startsWith('#'));
  const nonHeading = lines.find((l) => !l.startsWith('#') && !l.startsWith('>') && !l.startsWith('- '));
  const parts = [heading?.replace(/^#+\s*/, ''), nonHeading].filter(Boolean);
  return parts.join(' — ').slice(0, 280);
}
