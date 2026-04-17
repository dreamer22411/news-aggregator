import { Article } from "./rss-fetcher";

interface CacheEntry {
  articles: Article[];
  timestamp: number;
}

const CACHE_TTL = 15 * 60 * 1000; // 15 phút
const cache = new Map<string, CacheEntry>();

export function getCached(sourceId: string): Article[] | null {
  const entry = cache.get(sourceId);
  if (!entry) return null;

  const isExpired = Date.now() - entry.timestamp > CACHE_TTL;
  if (isExpired) {
    cache.delete(sourceId);
    return null;
  }

  return entry.articles;
}

export function setCache(sourceId: string, articles: Article[]): void {
  cache.set(sourceId, {
    articles,
    timestamp: Date.now(),
  });
}

export function clearCache(sourceId?: string): void {
  if (sourceId) {
    cache.delete(sourceId);
  } else {
    cache.clear();
  }
}
