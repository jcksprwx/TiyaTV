import { EpgProgram } from '@/types';

/**
 * Parses XMLTV datetime format: YYYYMMDDHHmmss [+-]HHMM
 * Example: 20261212133000 +0530
 */
export function parseXmltvDate(raw: string): number | null {
  const cleaned = raw.trim();
  const match = cleaned.match(
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-])(\d{2})(\d{2}))?/
  );
  if (!match) return null;

  const [, year, month, day, hour, minute, second, sign, tzH, tzM] = match;
  const utcBase = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second)
  );

  if (!sign || !tzH || !tzM) {
    return utcBase;
  }

  const offsetMinutes = Number(tzH) * 60 + Number(tzM);
  const offsetMs = offsetMinutes * 60 * 1000;
  // If timezone is +0530, local time is UTC + 5h30m, so UTC = local - 5h30m
  return sign === '+' ? utcBase - offsetMs : utcBase + offsetMs;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function extractTagText(block: string, tagName: string): string | undefined {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  if (!match) return undefined;
  return decodeXmlEntities(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();
}

/**
 * Parses XMLTV XML into a map keyed by channelId.
 * Uses fast regex scanning over <programme> blocks so it can run without heavy DOM overhead.
 */
export function parseXmltv(xmlContent: string, filterChannelIds?: Set<string>): Map<string, EpgProgram[]> {
  const result = new Map<string, EpgProgram[]>();
  if (!xmlContent || typeof xmlContent !== 'string') return result;

  const progRegex = /<programme\s+([^>]+)>([\s\S]*?)<\/programme>/gi;
  let match: RegExpExecArray | null;

  while ((match = progRegex.exec(xmlContent)) !== null) {
    const attrs = match[1];
    const body = match[2];

    const channelMatch = attrs.match(/channel=["']([^"']+)["']/i);
    const startMatch = attrs.match(/start=["']([^"']+)["']/i);
    const stopMatch = attrs.match(/stop=["']([^"']+)["']/i);

    if (!channelMatch || !startMatch || !stopMatch) continue;

    const channelId = channelMatch[1].trim();
    if (filterChannelIds && !filterChannelIds.has(channelId)) continue;

    const start = parseXmltvDate(startMatch[1]);
    const end = parseXmltvDate(stopMatch[1]);
    if (start === null || end === null || end <= start) continue;

    const title = extractTagText(body, 'title');
    if (!title) continue;

    const description = extractTagText(body, 'desc');
    const category = extractTagText(body, 'category');

    const list = result.get(channelId) ?? [];
    list.push({
      channelId,
      title,
      description,
      category,
      start,
      end,
    });
    result.set(channelId, list);
  }

  for (const [, programs] of result) {
    programs.sort((a, b) => a.start - b.start);
  }

  return result;
}
