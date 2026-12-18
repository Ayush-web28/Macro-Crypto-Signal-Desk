import type { UserContextSummary } from '@/types';

const ALLOWED_EXTENSIONS = ['.csv', '.json', '.txt', '.ics'] as const;
export const MAX_CONTEXT_FILE_BYTES = 512 * 1024; // 512KB

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

export function isSupportedContextFile(fileName: string): boolean {
  const ext = getFileExtension(fileName);
  return (ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
}

function parseCsv(content: string): { itemCount: number; highlights: string[] } {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return { itemCount: 0, highlights: [] };

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1);
  const highlights = rows.slice(0, 6).map((row) => {
    const cols = row.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    return headers
      .slice(0, 4)
      .map((h, i) => (cols[i] ? `${h}: ${cols[i]}` : null))
      .filter(Boolean)
      .join(' | ');
  });

  return { itemCount: rows.length || lines.length, highlights: highlights.filter(Boolean) };
}

function parseJson(content: string): { itemCount: number; highlights: string[] } {
  const parsed = JSON.parse(content);
  if (Array.isArray(parsed)) {
    const highlights = parsed.slice(0, 6).map((item) =>
      typeof item === 'object' && item !== null
        ? Object.entries(item)
            .slice(0, 4)
            .map(([k, v]) => `${k}: ${String(v)}`)
            .join(' | ')
        : String(item)
    );
    return { itemCount: parsed.length, highlights };
  }
  if (typeof parsed === 'object' && parsed !== null) {
    const entries = Object.entries(parsed);
    const highlights = entries
      .slice(0, 6)
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : String(v)}`);
    return { itemCount: entries.length, highlights };
  }
  return { itemCount: 1, highlights: [String(parsed).slice(0, 140)] };
}

function parseIcs(content: string): { itemCount: number; highlights: string[] } {
  const unfolded = content.replace(/\r?\n[ \t]/g, '');
  const eventBlocks = unfolded.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/gi) ?? [];
  const highlights: string[] = [];

  for (const block of eventBlocks.slice(0, 8)) {
    const summary = block.match(/^SUMMARY(?:;[^:]*)?:(.*)$/im)?.[1]?.trim();
    const dtstart = block.match(/^DTSTART(?:;[^:]*)?:(.*)$/im)?.[1]?.trim();
    if (summary) {
      highlights.push(dtstart ? `${dtstart} — ${summary}` : summary);
    }
  }

  return { itemCount: eventBlocks.length, highlights };
}

function parseTxt(content: string): { itemCount: number; highlights: string[] } {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return {
    itemCount: lines.length,
    highlights: lines.slice(0, 6).map((l) => l.slice(0, 140)),
  };
}

export function parseUserContextFile(fileName: string, content: string): UserContextSummary {
  if (!isSupportedContextFile(fileName)) {
    throw new Error('Unsupported file type. Upload .csv, .json, .txt, or .ics.');
  }
  if (content.length > MAX_CONTEXT_FILE_BYTES) {
    throw new Error('File exceeds 512KB limit.');
  }

  const ext = getFileExtension(fileName);
  let result: { itemCount: number; highlights: string[] };

  if (ext === '.csv') {
    result = parseCsv(content);
  } else if (ext === '.json') {
    result = parseJson(content);
  } else if (ext === '.ics') {
    result = parseIcs(content);
  } else {
    result = parseTxt(content);
  }

  return {
    fileName,
    fileType: ext.replace('.', '').toUpperCase(),
    itemCount: result.itemCount,
    highlights: result.highlights,
    rawPreview: content.slice(0, 400).trim(),
  };
}
