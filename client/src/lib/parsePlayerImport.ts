export type ParsedPlayerImport = {
  name: string;
  role: string;
  base_price: number;
  lineNumber: number;
  raw: string;
};

export type ParsePlayerImportResult = {
  players: ParsedPlayerImport[];
  skipped: { lineNumber: number; raw: string; reason: string }[];
};

const CANONICAL_ROLES = ['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper', 'Unspecified'] as const;

const ROLE_ALIASES: Record<string, (typeof CANONICAL_ROLES)[number]> = {
  bat: 'Batsman',
  batsman: 'Batsman',
  bats: 'Batsman',
  bt: 'Batsman',
  bowl: 'Bowler',
  bowler: 'Bowler',
  bw: 'Bowler',
  ar: 'All-rounder',
  all: 'All-rounder',
  alll: 'All-rounder',
  allrounder: 'All-rounder',
  'all-rounder': 'All-rounder',
  'all rounder': 'All-rounder',
  wk: 'Wicketkeeper',
  keeper: 'Wicketkeeper',
  wicketkeeper: 'Wicketkeeper',
  'wicket-keeper': 'Wicketkeeper',
  'wicket keeper': 'Wicketkeeper',
  unspecified: 'Unspecified',
  na: 'Unspecified',
  '-': 'Unspecified',
};

export function normalizeImportRole(raw: string): (typeof CANONICAL_ROLES)[number] {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleaned) return 'Unspecified';
  if (ROLE_ALIASES[cleaned]) return ROLE_ALIASES[cleaned];
  const compact = cleaned.replace(/\s+/g, '');
  if (ROLE_ALIASES[compact]) return ROLE_ALIASES[compact];
  const title = raw.trim().replace(/\s+/g, ' ');
  const match = CANONICAL_ROLES.find((r) => r.toLowerCase() === cleaned);
  return match ?? 'Unspecified';
}

function parsePrice(token: string): number | null {
  const n = parseInt(token.replace(/,/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseSingleLine(line: string, defaultBasePrice: number, lineNumber: number): ParsedPlayerImport | null {
  let text = line.trim().replace(/^\u2060+/g, '').replace(/^\d+\.\s*/, '');
  if (!text || text.startsWith('#') || text.startsWith('//')) return null;
  text = text.replace(/\s+,/g, ',').replace(/,\s+/g, ', ');

  let name = text;
  let role = 'Unspecified';
  let base_price = defaultBasePrice;

  const angle = text.match(/^(.+?)\s*<([^>]+)>\s*$/);
  if (angle) {
    name = angle[1].trim();
    role = normalizeImportRole(angle[2]);
    return finalize(name, role, base_price, lineNumber, line);
  }

  if (text.includes('|')) {
    const [left, right] = text.split('|').map((s) => s.trim());
    if (left && right) {
      name = left;
      role = normalizeImportRole(right);
      return finalize(name, role, base_price, lineNumber, line);
    }
  }

  const dash = text.match(/^(.+?)\s+-\s+(.+)$/);
  if (dash) {
    const tail = dash[2].trim();
    const price = parsePrice(tail);
    if (price !== null && !/[a-z]/i.test(tail)) {
      name = dash[1].trim();
      base_price = price;
    } else {
      name = dash[1].trim();
      role = normalizeImportRole(tail);
    }
    return finalize(name, role, base_price, lineNumber, line);
  }

  if (text.includes(',')) {
    const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 1) name = parts[0];
    if (parts.length === 2) {
      const p = parsePrice(parts[1]);
      if (p !== null) base_price = p;
      else role = normalizeImportRole(parts[1]);
    } else if (parts.length >= 3) {
      const mid = parsePrice(parts[1]);
      if (mid !== null) base_price = mid;
      role = normalizeImportRole(parts[parts.length - 1]);
    }
    return finalize(name, role, base_price, lineNumber, line);
  }

  const tab = text.split('\t').map((s) => s.trim()).filter(Boolean);
  if (tab.length >= 2) {
    name = tab[0];
    role = normalizeImportRole(tab[1]);
    if (tab[2]) {
      const p = parsePrice(tab[2]);
      if (p !== null) base_price = p;
    }
    return finalize(name, role, base_price, lineNumber, line);
  }

  return finalize(name, role, base_price, lineNumber, line);
}

function finalize(
  name: string,
  role: string,
  base_price: number,
  lineNumber: number,
  raw: string
): ParsedPlayerImport | null {
  if (!name) return null;
  return { name, role, base_price, lineNumber, raw };
}

export function parsePlayerImportText(text: string, defaultBasePrice: number): ParsePlayerImportResult {
  const players: ParsedPlayerImport[] = [];
  const skipped: ParsePlayerImportResult['skipped'] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    try {
      const parsed = parseSingleLine(line, defaultBasePrice, lineNumber);
      if (!parsed) return;
      if (!parsed.name.trim()) {
        skipped.push({ lineNumber, raw: line, reason: 'Missing player name' });
        return;
      }
      players.push(parsed);
    } catch {
      skipped.push({ lineNumber, raw: line, reason: 'Could not parse line' });
    }
  });

  return { players, skipped };
}