import { Channel } from '@/types';
import {
  getCountryName,
  normalizeCountryCode,
  parseLanguagesList,
} from '@/utils/countryLanguage';
import { extractQualityFromText } from '@/utils/formatters';
import { isValidStreamUrl } from '@/utils/streamFormat';

interface RawExtInf {
  attributes: Record<string, string>;
  name: string;
  userAgent?: string;
  referrer?: string;
  extGroup?: string;
}

function hashString(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function parseAttributes(headerPart: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /([a-zA-Z0-9_-]+)=("([^"]*)"|'([^']*)'|([^\s,]*))/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(headerPart)) !== null) {
    const key = match[1].toLowerCase();
    const val = (match[3] ?? match[4] ?? match[5] ?? '').trim();
    if (val) {
      attrs[key] = val;
    }
  }
  return attrs;
}

function splitExtInfLine(line: string): { metaPart: string; name: string } {
  let inQuotes = false;
  let quoteChar = '';
  let lastCommaOutsideQuotes = -1;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if ((ch === '"' || ch === "'") && line[i - 1] !== '\\') {
      if (!inQuotes) {
        inQuotes = true;
        quoteChar = ch;
      } else if (quoteChar === ch) {
        inQuotes = false;
        quoteChar = '';
      }
    } else if (ch === ',' && !inQuotes) {
      lastCommaOutsideQuotes = i;
    }
  }

  if (lastCommaOutsideQuotes === -1) {
    return { metaPart: line, name: '' };
  }

  return {
    metaPart: line.slice(0, lastCommaOutsideQuotes),
    name: line.slice(lastCommaOutsideQuotes + 1).trim(),
  };
}

function inferCountryFromTvgId(tvgId?: string): string | undefined {
  if (!tvgId) return undefined;
  // iptv-org IDs often end in .in, .us, .uk, or .in@SD
  const base = tvgId.split('@')[0];
  const parts = base.split('.');
  if (parts.length >= 2) {
    const suffix = parts[parts.length - 1];
    if (/^[a-zA-Z]{2}$/.test(suffix)) {
      return suffix.toUpperCase();
    }
  }
  return undefined;
}

function parseCategories(groupRaw?: string): { group: string; categories: string[] } {
  if (!groupRaw || !groupRaw.trim()) {
    return { group: 'General', categories: ['General'] };
  }
  const parts = groupRaw
    .split(/[;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return { group: 'General', categories: ['General'] };
  }
  const unique = Array.from(new Set(parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1))));
  return { group: unique[0], categories: unique };
}

export function parseM3U(
  content: string,
  sourceId = 'iptv-org',
  now = Date.now()
): Channel[] {
  if (!content || typeof content !== 'string') {
    return [];
  }

  const lines = content.split(/\r?\n/);
  const channelsByUrl = new Map<string, Channel>();
  let currentInf: RawExtInf | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTM3U')) {
      continue;
    }

    if (line.startsWith('#EXTINF:')) {
      const body = line.slice(8);
      const { metaPart, name } = splitExtInfLine(body);
      const attributes = parseAttributes(metaPart);
      currentInf = {
        attributes,
        name: name || attributes['tvg-name'] || '',
      };
      continue;
    }

    if (line.startsWith('#EXTGRP:') && currentInf) {
      currentInf.extGroup = line.slice(8).trim();
      continue;
    }

    if (line.startsWith('#EXTVLCOPT:') && currentInf) {
      const opt = line.slice(11).trim();
      if (opt.toLowerCase().startsWith('http-user-agent=')) {
        currentInf.userAgent = opt.slice(16).trim();
      } else if (opt.toLowerCase().startsWith('http-referrer=')) {
        currentInf.referrer = opt.slice(14).trim();
      }
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    // Stream URL line
    if (!isValidStreamUrl(line)) {
      currentInf = null;
      continue;
    }

    const url = line;
    const attrs = currentInf?.attributes ?? {};
    const rawName = (currentInf?.name || attrs['tvg-name'] || 'Unnamed Channel').trim();
    if (!rawName) {
      currentInf = null;
      continue;
    }

    const tvgId = attrs['tvg-id']?.trim() || undefined;
    const logo = attrs['tvg-logo']?.trim() || undefined;
    const rawCountry = attrs['tvg-country'] || inferCountryFromTvgId(tvgId);
    const country = normalizeCountryCode(rawCountry);
    const countryName = getCountryName(country);
    const { codes: languages, names: languageNames } = parseLanguagesList(attrs['tvg-language']);
    const { group, categories } = parseCategories(attrs['group-title'] || currentInf?.extGroup);
    const quality = extractQualityFromText(rawName) || extractQualityFromText(tvgId || '');

    const normalizedUrlKey = url.trim();
    const existing = channelsByUrl.get(normalizedUrlKey);

    if (existing) {
      // Merge richer metadata if duplicate stream URL appears across playlists
      if (!existing.logo && logo) existing.logo = logo;
      if (!existing.tvgId && tvgId) existing.tvgId = tvgId;
      if (existing.country === 'UNKNOWN' && country !== 'UNKNOWN') {
        existing.country = country;
        existing.countryName = countryName;
      }
      if (languages.length > 0) {
        const langSet = new Set([...existing.languages, ...languages]);
        const nameSet = new Set([...existing.languageNames, ...languageNames]);
        existing.languages = Array.from(langSet);
        existing.languageNames = Array.from(nameSet);
      }
      if (categories.length > 0) {
        const catSet = new Set([...existing.categories, ...categories]);
        if (catSet.size > 1) catSet.delete('General');
        existing.categories = Array.from(catSet);
        existing.group = existing.categories[0] || existing.group;
      }
      if (!existing.quality && quality) existing.quality = quality;
    } else {
      const id = `${sourceId}:${tvgId ? tvgId : 'ch'}:${hashString(normalizedUrlKey)}`;
      channelsByUrl.set(normalizedUrlKey, {
        id,
        name: rawName,
        url: normalizedUrlKey,
        logo,
        group,
        categories,
        country,
        countryName,
        languages,
        languageNames,
        tvgId,
        quality,
        status: 'unknown',
        sourceId,
        addedAt: now,
        userAgent: currentInf?.userAgent || attrs['user-agent'],
        referrer: currentInf?.referrer || attrs['referrer'],
      });
    }

    currentInf = null;
  }

  return Array.from(channelsByUrl.values());
}
