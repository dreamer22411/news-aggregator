import { NEWS_SOURCES } from "./sources";

export interface Article {
  title: string;
  link: string;
  description: string;
  imageUrl: string | null;
  pubDate: string;
  source: string;
  summary?: string;
}

export async function fetchRSS(sourceId: string): Promise<Article[]> {
  const source = NEWS_SOURCES.find((s) => s.id === sourceId);
  if (!source) throw new Error(`Unknown source: ${sourceId}`);

  const res = await fetch(source.rssUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch RSS from ${source.name}: ${res.status}`);
  }

  const xml = await res.text();
  return parseRSSXml(xml, sourceId);
}

function parseRSSXml(xml: string, sourceId: string): Article[] {
  const articles: Article[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null && articles.length < 15) {
    const itemXml = match[1];
    const title = extractTag(itemXml, "title");
    const link = extractTag(itemXml, "link");
    const description = stripHtml(extractTag(itemXml, "description"));
    const pubDate = extractTag(itemXml, "pubDate");
    const imageUrl = extractImage(itemXml);

    if (title && link) {
      articles.push({
        title: decodeHtmlEntities(title),
        link,
        description: decodeHtmlEntities(description),
        imageUrl,
        pubDate,
        source: sourceId,
      });
    }
  }

  return articles;
}

function extractTag(xml: string, tag: string): string {
  // Handle CDATA
  const cdataRegex = new RegExp(
    `<${tag}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tag}>`,
  );
  const cdataMatch = xml.match(cdataRegex);
  if (cdataMatch) return cdataMatch[1].trim();

  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`);
  const m = xml.match(regex);
  return m ? m[1].trim() : "";
}

function extractImage(xml: string): string | null {
  // Try enclosure tag
  const enclosure = xml.match(/<enclosure[^>]+url="([^"]+)"/);
  if (enclosure) return enclosure[1];

  // Try media:content
  const media = xml.match(/<media:content[^>]+url="([^"]+)"/);
  if (media) return media[1];

  // Try img in description
  const img = xml.match(/<img[^>]+src="([^"]+)"/);
  if (img) return img[1];

  return null;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").trim();
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}
