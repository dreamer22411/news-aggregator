import { NextRequest, NextResponse } from "next/server";
import { fetchRSS } from "@/lib/rss-fetcher";
import { summarizeArticles } from "@/lib/summarizer";
import { getCached, setCache, clearCache } from "@/lib/cache";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sourceId = searchParams.get("source");
  const refresh = searchParams.get("refresh") === "true";

  if (!sourceId) {
    return NextResponse.json(
      { error: "Thiếu tham số source" },
      { status: 400 },
    );
  }

  try {
    // Kiểm tra cache (trừ khi refresh)
    if (!refresh) {
      const cached = getCached(sourceId);
      if (cached) {
        return NextResponse.json({
          articles: cached,
          fromCache: true,
          timestamp: Date.now(),
        });
      }
    } else {
      clearCache(sourceId);
    }

    // Fetch RSS
    const articles = await fetchRSS(sourceId);

    // Tóm tắt bằng AI
    const summarized = await summarizeArticles(articles);

    // Lưu cache
    setCache(sourceId, summarized);

    return NextResponse.json({
      articles: summarized,
      fromCache: false,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error(`Error fetching news for ${sourceId}:`, error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Lỗi khi lấy tin tức",
      },
      { status: 500 },
    );
  }
}
