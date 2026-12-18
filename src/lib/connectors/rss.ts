import { fetchTextWithTimeout, isTimestampStale } from '@/lib/fetch-utils';
import type { FeedStatus, MacroHeadline, SourceCitation } from '@/types';

interface FeedConfig {
  id: string;
  name: string;
  url: string;
  category: MacroHeadline['category'];
}

const RSS_FEEDS: FeedConfig[] = [
  {
    id: 'fed-monetary',
    name: 'Federal Reserve Monetary Policy',
    url: 'https://www.federalreserve.gov/feeds/press_monetary.xml',
    category: 'fed',
  },
  {
    id: 'fed-all',
    name: 'Federal Reserve Press Releases',
    url: 'https://www.federalreserve.gov/feeds/press_all.xml',
    category: 'fed',
  },
  {
    id: 'fed-speeches',
    name: 'Federal Reserve Speeches',
    url: 'https://www.federalreserve.gov/feeds/speeches.xml',
    category: 'fed',
  },
  {
    id: 'coindesk-rss',
    name: 'CoinDesk Markets & Policy',
    url: 'https://www.coindesk.com/arc/outboundfeeds/rss/',
    category: 'crypto',
  },
];

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? decodeEntities(match[1]) : '';
}

function extractAtomLink(block: string): string {
  const linkHref = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (linkHref) return linkHref[1].trim();
  return extractTag(block, 'link');
}

function parseRssItems(xml: string, feed: FeedConfig): MacroHeadline[] {
  const items: MacroHeadline[] = [];
  const itemMatches = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) ?? [];

  for (let i = 0; i < Math.min(itemMatches.length, 6); i++) {
    const block = itemMatches[i];
    const title = extractTag(block, 'title');
    const url = extractAtomLink(block);
    const rawDate =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'published') ||
      extractTag(block, 'dc:date');
    const summary =
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'content');

    if (!title || !url) continue;

    let publishedAt: string | null = null;
    if (rawDate) {
      const parsed = Date.parse(rawDate);
      if (!Number.isNaN(parsed)) {
        publishedAt = new Date(parsed).toISOString();
      }
    }

    items.push({
      id: `${feed.id}-${i}-${title.slice(0, 24).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title,
      url,
      publishedAt,
      source: feed.name,
      summary: summary.slice(0, 220),
      category: feed.category,
    });
  }

  return items;
}

export async function fetchMacroRssSignals(): Promise<{
  status: FeedStatus;
  headlines: MacroHeadline[];
  citations: SourceCitation[];
  error?: string;
}> {
  const results = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const xml = await fetchTextWithTimeout(feed.url, 6500);
      const parsed = parseRssItems(xml, feed);
      return { feed, parsed };
    })
  );

  const headlines: MacroHeadline[] = [];
  const citations: SourceCitation[] = [];
  let liveFeeds = 0;

  results.forEach((res, idx) => {
    const feed = RSS_FEEDS[idx];
    if (res.status === 'fulfilled' && res.value.parsed.length > 0) {
      liveFeeds += 1;
      headlines.push(...res.value.parsed);
      const latestDate = res.value.parsed[0]?.publishedAt ?? null;
      const stale = isTimestampStale(latestDate, 14 * 24 * 60 * 60 * 1000);
      citations.push({
        id: feed.id,
        title: feed.name,
        provider: 'Public RSS Feed',
        url: feed.url,
        observedAt: latestDate ?? new Date().toISOString(),
        status: stale ? 'stale' : 'live',
        category: 'macro',
      });
    } else {
      const reason =
        res.status === 'rejected'
          ? res.reason instanceof Error
            ? res.reason.message
            : 'RSS fetch failed'
          : 'No items parsed from feed';
      citations.push({
        id: feed.id,
        title: feed.name,
        provider: 'Public RSS Feed',
        url: feed.url,
        observedAt: null,
        status: 'unavailable',
        category: 'macro',
        note: reason,
      });
    }
  });

  // Deduplicate by URL and sort newest first
  const seenUrls = new Set<string>();
  const deduped = headlines
    .filter((h) => {
      if (seenUrls.has(h.url)) return false;
      seenUrls.add(h.url);
      return true;
    })
    .sort((a, b) => {
      const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
      const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
      return tb - ta;
    })
    .slice(0, 12);

  let status: FeedStatus = 'live';
  if (liveFeeds === 0) status = 'unavailable';
  else if (liveFeeds < RSS_FEEDS.length) status = 'stale';

  return {
    status,
    headlines: deduped,
    citations,
    error: liveFeeds === 0 ? 'All Fed & macro RSS feeds unavailable' : undefined,
  };
}
