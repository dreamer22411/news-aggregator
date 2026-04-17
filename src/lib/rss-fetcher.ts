/**
 * RSS Fetcher - Nâng cấp theo kỹ thuật OpenClaw
 *
 * Thay đổi so với phiên bản cũ:
 * 1. RSS parsing vẫn dùng regex (tin cậy với RSS XML) nhưng cải tiến decode entities
 * 2. Fetch nội dung đầy đủ bài viết bằng linkedom + @mozilla/readability
 * 3. HTML → Markdown converter giữ cấu trúc nội dung cho AI tóm tắt chính xác hơn
 */

import { NEWS_SOURCES } from "./sources";
import { fetchArticleContent, htmlToMarkdown } from "./web-fetch-utils";

export interface Article {
  title: string;
  link: string;
  description: string;
  fullContent?: string; // Nội dung đầy đủ từ Readability (mới)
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
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9",
    },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch RSS from ${source.name}: ${res.status}`);
  }

  const xml = await res.text();
  const articles = parseRSSXml(xml, sourceId);

  // Fetch nội dung đầy đủ cho top bài (song song, có timeout)
  // Kỹ thuật OpenClaw: dùng linkedom + Readability để trích xuất nội dung chính
  const enriched = await enrichArticlesWithContent(articles.slice(0, 10));

  return enriched;
}

/**
 * Parse RSS XML - cải tiến với htmlToMarkdown từ OpenClaw cho description
 */
function parseRSSXml(xml: string, sourceId: string): Article[] {
  const articles: Article[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null && articles.length < 15) {
    const itemXml = match[1];
    const title = extractTag(itemXml, "title");
    const link = extractTag(itemXml, "link");
    const rawDescription = extractTag(itemXml, "description");
    // Dùng htmlToMarkdown từ OpenClaw thay vì regex stripHtml đơn giản
    const description = rawDescription
      ? htmlToMarkdown(rawDescription).text
      : "";
    const pubDate = extractTag(itemXml, "pubDate");
    const imageUrl = extractImage(itemXml);

    if (title && link) {
      articles.push({
        title: decodeEntities(title),
        link,
        description: decodeEntities(description),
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
    `<${tag}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tag}>`
  );
  const cdataMatch = xml.match(cdataRegex);
  if (cdataMatch) return cdataMatch[1].trim();

  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`);
  const m = xml.match(regex);
  return m ? m[1].trim() : "";
}

function extractImage(xml: string): string | null {
  const enclosure = xml.match(/<enclosure[^>]+url="([^"]+)"/);
  if (enclosure) return enclosure[1];

  const media = xml.match(/<media:content[^>]+url="([^"]+)"/);
  if (media) return media[1];

  const img = xml.match(/<img[^>]+src="([^"]+)"/);
  if (img) return img[1];

  return null;
}

/**
 * Fetch nội dung đầy đủ cho các bài viết (song song)
 * Kỹ thuật cốt lõi từ OpenClaw: linkedom + @mozilla/readability
 */
async function enrichArticlesWithContent(
  articles: Article[]
): Promise<Article[]> {
  const results = await Promise.allSettled(
    articles.map(async (article) => {
      const content = await fetchArticleContent(article.link);
      return {
        ...article,
        fullContent: content?.content
          ? truncate(content.content, 2000)
          : undefined,
      };
    })
  );

  return results.map((result, i) => {
    if (result.status === "fulfilled") return result.value;
    return articles[i];
  });
}

function truncate(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastSentence = cut.lastIndexOf(".");
  return lastSentence > maxChars * 0.7
    ? cut.slice(0, lastSentence + 1)
    : cut + "...";
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/gi, (_, dec) =>
      String.fromCharCode(Number.parseInt(dec, 10))
    );
}
