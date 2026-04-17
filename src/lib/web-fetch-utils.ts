/**
 * Web Fetch Utilities - Áp dụng kỹ thuật từ OpenClaw
 *
 * Sử dụng linkedom + @mozilla/readability để:
 * 1. Parse HTML thành DOM (thay vì regex)
 * 2. Trích xuất nội dung chính từ trang web (loại bỏ quảng cáo, sidebar...)
 * 3. Chuyển HTML → Markdown (giữ cấu trúc cho AI tóm tắt)
 */

import { parseHTML } from "linkedom";
import { Readability } from "@mozilla/readability";

// === HTML Entity Decoding (từ OpenClaw) ===
function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/gi, (_, dec) =>
      String.fromCharCode(Number.parseInt(dec, 10))
    );
}

function stripTags(value: string): string {
  return decodeEntities(value.replace(/<[^>]+>/g, ""));
}

function normalizeWhitespace(value: string): string {
  return value
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

// === HTML → Markdown Converter (từ OpenClaw) ===
export function htmlToMarkdown(html: string): { text: string; title?: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? normalizeWhitespace(stripTags(titleMatch[1]))
    : undefined;

  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, "");

  // Links → Markdown
  text = text.replace(
    /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    (_, href, body) => {
      const label = normalizeWhitespace(stripTags(body));
      return label ? `[${label}](${href})` : href;
    }
  );

  // Headings → Markdown
  text = text.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, body) => {
    const prefix = "#".repeat(Math.min(6, Number.parseInt(level, 10)));
    const label = normalizeWhitespace(stripTags(body));
    return `\n${prefix} ${label}\n`;
  });

  // List items → Markdown
  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, body) => {
    const label = normalizeWhitespace(stripTags(body));
    return label ? `\n- ${label}` : "";
  });

  // Block elements → newlines
  text = text
    .replace(/<(br|hr)\s*\/?>/gi, "\n")
    .replace(
      /<\/(p|div|section|article|header|footer|table|tr|ul|ol)>/gi,
      "\n"
    );

  text = stripTags(text);
  text = normalizeWhitespace(text);

  return { text, title };
}

// === Readability Content Extraction (từ OpenClaw) ===
const MAX_HTML_CHARS = 1_000_000;

export async function extractReadableContent(
  html: string,
  url: string
): Promise<{ text: string; title?: string } | null> {
  if (html.length > MAX_HTML_CHARS) return null;

  try {
    const { document } = parseHTML(html);
    try {
      (document as { baseURI?: string }).baseURI = url;
    } catch {
      // Best-effort
    }

    const reader = new Readability(document, { charThreshold: 0 });
    const parsed = reader.parse();
    if (!parsed?.content) return null;

    const title = parsed.title || undefined;
    const rendered = htmlToMarkdown(parsed.content);

    return {
      text: rendered.text,
      title: title ?? rendered.title,
    };
  } catch {
    return null;
  }
}

// === Fallback: Basic HTML extraction ===
export function extractBasicContent(html: string): {
  text: string;
  title?: string;
} {
  const rendered = htmlToMarkdown(html);
  return {
    text: rendered.text,
    title: rendered.title,
  };
}

// === Fetch article full content ===
const FETCH_TIMEOUT = 10_000; // 10s

export async function fetchArticleContent(
  url: string
): Promise<{ content: string; title?: string } | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html;q=0.9, */*;q=0.1",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      signal: controller.signal,
      redirect: "follow",
    });

    clearTimeout(timeoutId);

    if (!res.ok) return null;

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return null;

    const html = await res.text();

    // Thử Readability trước (như OpenClaw)
    const readable = await extractReadableContent(html, url);
    if (readable && readable.text.length > 100) {
      return { content: readable.text, title: readable.title };
    }

    // Fallback: basic HTML extraction
    const basic = extractBasicContent(html);
    if (basic.text.length > 100) {
      return { content: basic.text, title: basic.title };
    }

    return null;
  } catch {
    return null;
  }
}
