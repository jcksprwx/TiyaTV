import { parseXmltv } from '@/parser/xmltvParser';
import { getEpgForChannel, saveEpgBatch } from '@/storage/indexedDb';
import { EpgProgram } from '@/types';

/**
 * iptv-org/epg publishes country/source XML guides or iptv-org/api/guides.json.
 * We fetch guides metadata when needed and load XMLTV guides on demand for the TV Guide
 * or currently playing channels, caching results in IndexedDB.
 */
const GUIDES_API_URL = 'https://iptv-org.github.io/api/guides.json';

interface GuideEntry {
  channel: string;
  site: string;
  lang: string;
  url?: string;
}

let guidesIndexPromise: Promise<Map<string, GuideEntry[]>> | null = null;

async function getGuidesIndex(): Promise<Map<string, GuideEntry[]>> {
  if (!guidesIndexPromise) {
    guidesIndexPromise = (async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        const res = await fetch(GUIDES_API_URL, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) return new Map();
        const data = (await res.json()) as GuideEntry[];
        const map = new Map<string, GuideEntry[]>();
        if (Array.isArray(data)) {
          for (const g of data) {
            if (!g.channel) continue;
            const list = map.get(g.channel) ?? [];
            list.push(g);
            map.set(g.channel, list);
          }
        }
        return map;
      } catch {
        return new Map();
      }
    })();
  }
  return guidesIndexPromise;
}

export async function loadEpgForChannel(
  tvgId?: string
): Promise<{ programs: EpgProgram[]; sourceAvailable: boolean }> {
  if (!tvgId) {
    return { programs: [], sourceAvailable: false };
  }

  const cleanId = tvgId.split('@')[0];
  const cached = await getEpgForChannel(cleanId);
  const now = Date.now();
  const hasFuture = cached.some((p) => p.end > now);
  if (hasFuture) {
    return { programs: cached, sourceAvailable: true };
  }

  // Check if a guide URL exists in guides.json
  const index = await getGuidesIndex();
  const entries = index.get(cleanId) || index.get(tvgId);
  const guideWithUrl = entries?.find((e) => e.url && e.url.endsWith('.xml'));

  if (!guideWithUrl?.url) {
    return { programs: cached, sourceAvailable: cached.length > 0 };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(guideWithUrl.url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { programs: cached, sourceAvailable: false };
    }
    const xml = await res.text();
    const parsed = parseXmltv(xml, new Set([cleanId, tvgId]));
    if (parsed.size > 0) {
      await saveEpgBatch(parsed);
      const found = parsed.get(cleanId) || parsed.get(tvgId) || [];
      return { programs: found, sourceAvailable: found.length > 0 };
    }
  } catch {
    // Graceful fallback when CORS or network blocks external XMLTV host
  }

  return { programs: cached, sourceAvailable: cached.length > 0 };
}

export async function importXmltvEpgFromUrl(
  url: string,
  channelIds?: Set<string>
): Promise<number> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch EPG XMLTV (${res.status})`);
  }
  const xml = await res.text();
  const parsed = parseXmltv(xml, channelIds);
  if (parsed.size === 0) {
    throw new Error('No matching EPG program entries found in XMLTV source.');
  }
  await saveEpgBatch(parsed);
  let total = 0;
  for (const list of parsed.values()) total += list.length;
  return total;
}

export function getCurrentAndUpcomingPrograms(
  programs: EpgProgram[],
  now = Date.now()
): { current: EpgProgram | null; upcoming: EpgProgram[] } {
  if (!programs || programs.length === 0) {
    return { current: null, upcoming: [] };
  }
  let current: EpgProgram | null = null;
  const upcoming: EpgProgram[] = [];

  for (const prog of programs) {
    if (prog.start <= now && prog.end > now) {
      current = prog;
    } else if (prog.start > now) {
      upcoming.push(prog);
    }
  }

  return { current, upcoming: upcoming.slice(0, 12) };
}
