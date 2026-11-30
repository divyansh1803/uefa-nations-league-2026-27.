import { getNationAnthemMeta, NATION_ANTHEMS } from '../data/nationAnthems';

export type RecordingSourceOrigin = 'wikimedia-commons' | 'wikipedia-media';

export interface AnthemRecordingResult {
  nationId: string;
  fileTitle: string;
  displayTitle: string;
  audioUrl: string;
  commonsPageUrl: string;
  mime: string;
  sizeBytes: number;
  license: string;
  artist: string;
  description: string;
  playableInBrowser: boolean;
  sourceOrigin: RecordingSourceOrigin;
  fetchedAt: number;
}

export interface NationRecordingLookup {
  nationId: string;
  status: 'idle' | 'searching' | 'ready' | 'fallback';
  selected: AnthemRecordingResult | null;
  alternatives: AnthemRecordingResult[];
  searchQueryUsed: string;
  error?: string;
}

interface MediaWikiExtMetadataField {
  value?: string;
}

interface MediaWikiImageInfo {
  url?: string;
  descriptionurl?: string;
  mime?: string;
  size?: number;
  mediatype?: string;
  extmetadata?: {
    LicenseShortName?: MediaWikiExtMetadataField;
    Artist?: MediaWikiExtMetadataField;
    ImageDescription?: MediaWikiExtMetadataField;
    ObjectName?: MediaWikiExtMetadataField;
  };
}

interface MediaWikiPage {
  pageid?: number;
  title?: string;
  imageinfo?: MediaWikiImageInfo[];
}

interface MediaWikiQueryResponse {
  query?: {
    pages?: Record<string, MediaWikiPage> | MediaWikiPage[];
  };
}

interface WikipediaImagesResponse {
  query?: {
    pages?: Record<
      string,
      {
        images?: Array<{ title?: string }>;
      }
    >;
  };
}

const STORAGE_KEY = 'unl_anthem_search_cache_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const lookupStore = new Map<string, NationRecordingLookup>();
const inflightSearches = new Map<string, Promise<NationRecordingLookup>>();
const listeners = new Set<() => void>();
let cacheHydrated = false;

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function hydrateCache() {
  if (cacheHydrated || typeof window === 'undefined') return;
  cacheHydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, NationRecordingLookup>;
    const now = Date.now();
    for (const [nationId, entry] of Object.entries(parsed)) {
      if (!entry || !entry.nationId) continue;
      if (entry.selected && now - entry.selected.fetchedAt > CACHE_TTL_MS) continue;
      lookupStore.set(nationId, {
        ...entry,
        status: entry.selected ? 'ready' : entry.status === 'searching' ? 'idle' : entry.status,
      });
    }
  } catch {
    // Ignore corrupt localStorage entries
  }
}

function persistCache() {
  if (typeof window === 'undefined') return;
  try {
    const serializable: Record<string, NationRecordingLookup> = {};
    for (const [nationId, entry] of lookupStore.entries()) {
      if (entry.status === 'ready' || entry.status === 'fallback') {
        serializable[nationId] = entry;
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota issues
  }
}

export function subscribeAnthemSearchCache(listener: () => void): () => void {
  hydrateCache();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCachedNationRecording(nationId: string): NationRecordingLookup {
  hydrateCache();
  return (
    lookupStore.get(nationId) ?? {
      nationId,
      status: 'idle',
      selected: null,
      alternatives: [],
      searchQueryUsed: '',
    }
  );
}

export function getAllCachedNationRecordings(): Record<string, NationRecordingLookup> {
  hydrateCache();
  const out: Record<string, NationRecordingLookup> = {};
  for (const [id, entry] of lookupStore.entries()) {
    out[id] = entry;
  }
  return out;
}

export function selectAlternativeRecording(nationId: string, audioUrl: string) {
  hydrateCache();
  const current = lookupStore.get(nationId);
  if (!current) return;
  const match = current.alternatives.find((item) => item.audioUrl === audioUrl);
  if (!match) return;
  lookupStore.set(nationId, {
    ...current,
    selected: match,
    status: 'ready',
  });
  persistCache();
  notifyListeners();
}

function stripHtmlTags(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanFileDisplayTitle(fileTitle: string): string {
  return fileTitle
    .replace(/^File:/i, '')
    .replace(/\.(ogg|oga|mp3|wav|flac|opus|m4a|webm)$/i, '')
    .replace(/_/g, ' ')
    .trim();
}

export function isBrowserAudioMimePlayable(mime: string, url: string): boolean {
  if (typeof Audio === 'undefined') return false;
  const lowerMime = (mime || '').toLowerCase();
  const lowerUrl = (url || '').toLowerCase();

  if (lowerMime.includes('midi') || lowerUrl.endsWith('.mid') || lowerUrl.endsWith('.midi')) {
    return false;
  }

  try {
    const probe = new Audio();
    if (lowerMime.includes('mpeg') || lowerMime.includes('mp3') || lowerUrl.endsWith('.mp3')) {
      return probe.canPlayType('audio/mpeg') !== '';
    }
    if (lowerMime.includes('wav') || lowerUrl.endsWith('.wav')) {
      return probe.canPlayType('audio/wav') !== '';
    }
    if (lowerMime.includes('flac') || lowerUrl.endsWith('.flac')) {
      return probe.canPlayType('audio/flac') !== '';
    }
    if (lowerMime.includes('webm') || lowerUrl.endsWith('.webm')) {
      return probe.canPlayType('audio/webm; codecs="opus"') !== '' || probe.canPlayType('audio/webm') !== '';
    }
    if (
      lowerMime.includes('ogg') ||
      lowerMime.includes('opus') ||
      lowerUrl.endsWith('.ogg') ||
      lowerUrl.endsWith('.oga') ||
      lowerUrl.endsWith('.opus')
    ) {
      return (
        probe.canPlayType('audio/ogg; codecs="vorbis"') !== '' ||
        probe.canPlayType('audio/ogg; codecs="opus"') !== '' ||
        probe.canPlayType('application/ogg') !== ''
      );
    }
  } catch {
    return false;
  }
  return true;
}

function isSupportedAudioAsset(mime?: string, url?: string, mediatype?: string): boolean {
  const m = (mime || '').toLowerCase();
  const u = (url || '').toLowerCase();
  const mt = (mediatype || '').toLowerCase();
  if (!u) return false;
  if (m.includes('midi') || u.endsWith('.mid') || u.endsWith('.midi')) return false;
  if (mt === 'audio' || m.startsWith('audio/') || m === 'application/ogg') return true;
  return /\.(ogg|oga|mp3|wav|flac|opus|m4a|webm)(\?|$)/i.test(u);
}

function scoreRecordingRelevance(
  rec: AnthemRecordingResult,
  nationId: string,
  countryHint?: string
): number {
  const meta = getNationAnthemMeta(nationId);
  const titleLower = rec.displayTitle.toLowerCase();
  const descLower = rec.description.toLowerCase();
  const combined = `${titleLower} ${descLower}`;
  let score = 0;

  if (rec.playableInBrowser) score += 50;
  if (rec.mime.includes('mpeg') || rec.audioUrl.endsWith('.mp3')) score += 12;
  if (rec.mime.includes('wav') || rec.audioUrl.endsWith('.wav')) score += 8;
  if (rec.mime.includes('ogg')) score += 6;

  if (meta) {
    const cleanAnthem = meta.anthemTitle.toLowerCase();
    const firstWord = cleanAnthem.split(/\s+/)[0];
    if (titleLower.includes(cleanAnthem)) score += 45;
    else if (firstWord && firstWord.length > 3 && combined.includes(firstWord)) score += 20;
  }

  if (countryHint && combined.includes(countryHint.toLowerCase())) score += 18;
  if (combined.includes('national anthem') || combined.includes('anthem')) score += 20;
  if (combined.includes('us navy band') || combined.includes('united states navy band')) score += 16;
  if (combined.includes('instrumental') || combined.includes('orchestra') || combined.includes('band')) score += 10;
  if (combined.includes('vocal') || combined.includes('choir')) score += 6;
  if (combined.includes('speech') || combined.includes('pronunciation') || combined.includes('spoken')) score -= 45;
  if (rec.sizeBytes > 60_000 && rec.sizeBytes < 25_000_000) score += 8;
  if (rec.sizeBytes > 0 && rec.sizeBytes < 20_000) score -= 25;

  return score;
}

function extractPagesList(data: MediaWikiQueryResponse): MediaWikiPage[] {
  const raw = data?.query?.pages;
  if (!raw) return [];
  return Array.isArray(raw) ? raw : Object.values(raw);
}

export async function searchWikimediaCommonsAudio(
  query: string,
  nationId: string,
  signal?: AbortSignal
): Promise<AnthemRecordingResult[]> {
  const endpoint =
    `https://commons.wikimedia.org/w/api.php` +
    `?action=query` +
    `&generator=search` +
    `&gsrnamespace=6` +
    `&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrlimit=8` +
    `&prop=imageinfo` +
    `&iiprop=${encodeURIComponent('url|mime|size|mediatype|extmetadata')}` +
    `&format=json` +
    `&origin=*`;

  const response = await fetch(endpoint, { signal });
  if (!response.ok) {
    throw new Error(`Commons search HTTP ${response.status}`);
  }
  const data = (await response.json()) as MediaWikiQueryResponse;
  const pages = extractPagesList(data);
  const now = Date.now();
  const results: AnthemRecordingResult[] = [];

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info?.url) continue;
    const mime = info.mime || '';
    if (!isSupportedAudioAsset(mime, info.url, info.mediatype)) continue;

    const fileTitle = page.title || 'File:National_Anthem_Recording.ogg';
    const ext = info.extmetadata;
    const displayTitle =
      stripHtmlTags(ext?.ObjectName?.value) || cleanFileDisplayTitle(fileTitle);
    const license = stripHtmlTags(ext?.LicenseShortName?.value) || 'Public Domain / CC';
    const artist = stripHtmlTags(ext?.Artist?.value) || 'Wikimedia Commons Archive';
    const description = stripHtmlTags(ext?.ImageDescription?.value) || '';

    results.push({
      nationId,
      fileTitle,
      displayTitle,
      audioUrl: info.url,
      commonsPageUrl:
        info.descriptionurl ||
        `https://commons.wikimedia.org/wiki/${encodeURIComponent(fileTitle.replace(/ /g, '_'))}`,
      mime: mime || 'audio/ogg',
      sizeBytes: info.size ?? 0,
      license,
      artist,
      description,
      playableInBrowser: isBrowserAudioMimePlayable(mime, info.url),
      sourceOrigin: 'wikimedia-commons',
      fetchedAt: now,
    });
  }

  return results;
}

export async function searchWikipediaAnthemAudio(
  wikipediaArticle: string,
  nationId: string,
  signal?: AbortSignal
): Promise<AnthemRecordingResult[]> {
  if (!wikipediaArticle) return [];
  const decodedArticle = decodeURIComponent(wikipediaArticle);
  const wpEndpoint =
    `https://en.wikipedia.org/w/api.php` +
    `?action=query` +
    `&titles=${encodeURIComponent(decodedArticle)}` +
    `&prop=images` +
    `&imlimit=30` +
    `&format=json` +
    `&origin=*`;

  const wpRes = await fetch(wpEndpoint, { signal });
  if (!wpRes.ok) return [];
  const wpData = (await wpRes.json()) as WikipediaImagesResponse;
  const pages = Object.values(wpData?.query?.pages ?? {});
  const audioFileTitles = pages
    .flatMap((p) => p.images ?? [])
    .map((img) => img.title || '')
    .filter((title) => /\.(ogg|oga|mp3|wav|flac|opus)$/i.test(title))
    .slice(0, 6);

  if (audioFileTitles.length === 0) return [];

  const commonsTitlesUrl =
    `https://commons.wikimedia.org/w/api.php` +
    `?action=query` +
    `&titles=${encodeURIComponent(audioFileTitles.join('|'))}` +
    `&prop=imageinfo` +
    `&iiprop=${encodeURIComponent('url|mime|size|mediatype|extmetadata')}` +
    `&format=json` +
    `&origin=*`;

  const cRes = await fetch(commonsTitlesUrl, { signal });
  if (!cRes.ok) return [];
  const cData = (await cRes.json()) as MediaWikiQueryResponse;
  const cPages = extractPagesList(cData);
  const now = Date.now();
  const out: AnthemRecordingResult[] = [];

  for (const page of cPages) {
    const info = page.imageinfo?.[0];
    if (!info?.url) continue;
    const mime = info.mime || '';
    if (!isSupportedAudioAsset(mime, info.url, info.mediatype)) continue;
    const fileTitle = page.title || 'File:Anthem.ogg';
    const ext = info.extmetadata;
    out.push({
      nationId,
      fileTitle,
      displayTitle:
        stripHtmlTags(ext?.ObjectName?.value) || cleanFileDisplayTitle(fileTitle),
      audioUrl: info.url,
      commonsPageUrl:
        info.descriptionurl ||
        `https://commons.wikimedia.org/wiki/${encodeURIComponent(fileTitle.replace(/ /g, '_'))}`,
      mime: mime || 'audio/ogg',
      sizeBytes: info.size ?? 0,
      license: stripHtmlTags(ext?.LicenseShortName?.value) || 'Public Domain / CC',
      artist: stripHtmlTags(ext?.Artist?.value) || 'Wikipedia Anthem Media',
      description: stripHtmlTags(ext?.ImageDescription?.value) || '',
      playableInBrowser: isBrowserAudioMimePlayable(mime, info.url),
      sourceOrigin: 'wikipedia-media',
      fetchedAt: now,
    });
  }

  return out;
}

export async function searchNationAnthemRecording(
  nationId: string,
  options?: {
    customQuery?: string;
    forceRefresh?: boolean;
    countryName?: string;
    signal?: AbortSignal;
  }
): Promise<NationRecordingLookup> {
  hydrateCache();
  const customQuery = options?.customQuery?.trim();
  const existing = lookupStore.get(nationId);

  if (!options?.forceRefresh && !customQuery && existing?.status === 'ready' && existing.selected) {
    return existing;
  }

  const inflightKey = customQuery ? `${nationId}:${customQuery}` : nationId;
  const existingInflight = inflightSearches.get(inflightKey);
  if (existingInflight) return existingInflight;

  const meta = getNationAnthemMeta(nationId);
  const primaryQuery = customQuery
    ? customQuery.includes('filetype:')
      ? customQuery
      : `${customQuery} filetype:audio`
    : meta?.commonsSearchQuery ?? `${options?.countryName ?? nationId} national anthem filetype:audio`;

  lookupStore.set(nationId, {
    nationId,
    status: 'searching',
    selected: existing?.selected ?? null,
    alternatives: existing?.alternatives ?? [],
    searchQueryUsed: primaryQuery,
  });
  notifyListeners();

  const task = (async (): Promise<NationRecordingLookup> => {
    const collected = new Map<string, AnthemRecordingResult>();
    let usedQuery = primaryQuery;
    let lastError: string | undefined;

    const addHits = (hits: AnthemRecordingResult[]) => {
      for (const hit of hits) {
        if (!collected.has(hit.audioUrl)) {
          collected.set(hit.audioUrl, hit);
        }
      }
    };

    try {
      // 1. Primary Wikimedia Commons search
      const primaryHits = await searchWikimediaCommonsAudio(primaryQuery, nationId, options?.signal);
      addHits(primaryHits);

      // 2. Wikipedia official anthem article media lookup (often highest accuracy)
      if (!customQuery && meta?.wikipediaArticle && collected.size < 3) {
        const wpHits = await searchWikipediaAnthemAudio(
          meta.wikipediaArticle,
          nationId,
          options?.signal
        );
        addHits(wpHits);
      }

      // 3. Fallback Commons queries if primary yielded nothing
      if (!customQuery && collected.size === 0 && meta?.fallbackSearchQueries?.length) {
        for (const fbQuery of meta.fallbackSearchQueries) {
          usedQuery = fbQuery;
          const fbHits = await searchWikimediaCommonsAudio(fbQuery, nationId, options?.signal);
          addHits(fbHits);
          if (collected.size > 0) break;
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Search request failed';
    } finally {
      inflightSearches.delete(inflightKey);
    }

    const sorted = Array.from(collected.values()).sort(
      (a, b) =>
        scoreRecordingRelevance(b, nationId, options?.countryName) -
        scoreRecordingRelevance(a, nationId, options?.countryName)
    );

    const lookup: NationRecordingLookup =
      sorted.length > 0
        ? {
            nationId,
            status: 'ready',
            selected: sorted[0],
            alternatives: sorted.slice(0, 6),
            searchQueryUsed: usedQuery,
          }
        : {
            nationId,
            status: 'fallback',
            selected: null,
            alternatives: [],
            searchQueryUsed: usedQuery,
            error:
              lastError ||
              'No direct audio file matched on Wikimedia Commons; ceremonial synthesis ready.',
          };

    lookupStore.set(nationId, lookup);
    persistCache();
    notifyListeners();
    return lookup;
  })();

  inflightSearches.set(inflightKey, task);
  return task;
}

export async function batchFetchAll54Anthems(
  nationIds?: string[],
  onProgress?: (completed: number, total: number) => void,
  signal?: AbortSignal
): Promise<void> {
  hydrateCache();
  const ids = nationIds && nationIds.length > 0 ? nationIds : Object.keys(NATION_ANTHEMS);
  const queue = ids.filter((id) => {
    const cached = lookupStore.get(id);
    return !(cached?.status === 'ready' && cached.selected);
  });

  const total = ids.length;
  let completed = ids.length - queue.length;
  onProgress?.(completed, total);

  const concurrency = 4;
  let cursor = 0;

  async function worker() {
    while (cursor < queue.length) {
      if (signal?.aborted) return;
      const idx = cursor;
      cursor += 1;
      const nationId = queue[idx];
      await searchNationAnthemRecording(nationId, { signal });
      completed += 1;
      onProgress?.(Math.min(completed, total), total);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, queue.length)) }, () => worker()));
}
