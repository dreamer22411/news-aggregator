"use client";

import { useState, useCallback } from "react";
import { NEWS_SOURCES } from "@/lib/sources";

interface Article {
  title: string;
  link: string;
  description: string;
  fullContent?: string;
  imageUrl: string | null;
  pubDate: string;
  source: string;
  summary?: string;
}

export default function HomePage() {
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [lastFetch, setLastFetch] = useState<string | null>(null);

  const fetchNews = useCallback(
    async (sourceId: string, refresh = false) => {
      setLoading(true);
      setError(null);
      setSelectedSource(sourceId);

      try {
        const res = await fetch(
          `/api/news?source=${sourceId}${refresh ? "&refresh=true" : ""}`,
        );
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Lỗi khi lấy tin tức");
        }

        setArticles(data.articles);
        setFromCache(data.fromCache);
        setLastFetch(
          new Date(data.timestamp).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Đã xảy ra lỗi");
        setArticles([]);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const handleRefresh = () => {
    if (selectedSource) {
      fetchNews(selectedSource, true);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const currentSource = NEWS_SOURCES.find((s) => s.id === selectedSource);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-5">
          <h1 className="text-2xl font-bold text-slate-800">
            <span className="text-blue-600">Tin Tức</span> Tổng Hợp
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Tổng hợp và tóm tắt tin tức bằng AI từ các báo lớn tại Việt Nam
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Source Selector */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-slate-700 mb-3">
            Chọn nguồn tin
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {NEWS_SOURCES.map((source) => (
              <button
                key={source.id}
                onClick={() => fetchNews(source.id)}
                disabled={loading}
                className={`
                  relative flex flex-col items-center gap-2 p-4 rounded-xl border-2
                  transition-all duration-200 hover:shadow-md
                  ${
                    selectedSource === source.id
                      ? "border-blue-500 bg-blue-50 shadow-md"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }
                  ${loading ? "opacity-60 cursor-wait" : "cursor-pointer"}
                `}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                  style={{ backgroundColor: source.color }}
                >
                  {source.name.charAt(0)}
                </div>
                <span className="text-sm font-medium text-slate-700 text-center">
                  {source.name}
                </span>
                {selectedSource === source.id && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                    <svg
                      className="w-3 h-3 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Status Bar */}
        {selectedSource && (
          <div className="flex items-center justify-between mb-6 bg-white rounded-lg p-3 border">
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-600">
                Nguồn:{" "}
                <strong style={{ color: currentSource?.color }}>
                  {currentSource?.name}
                </strong>
              </span>
              {fromCache && (
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                  Từ cache
                </span>
              )}
              {lastFetch && (
                <span className="text-xs text-slate-400">
                  Cập nhật lúc {lastFetch}
                </span>
              )}
            </div>
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              <svg
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Làm mới
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4" />
            <p className="text-slate-500">
              Đang tải và tóm tắt tin tức bằng AI...
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            <p className="font-medium">Lỗi</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && articles.length === 0 && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📰</div>
            <h3 className="text-xl font-semibold text-slate-700 mb-2">
              Chào mừng đến với Tin Tức Tổng Hợp
            </h3>
            <p className="text-slate-500">
              Chọn một nguồn tin ở trên để bắt đầu đọc tin
            </p>
          </div>
        )}

        {/* Articles Grid */}
        {!loading && articles.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {articles.map((article, index) => (
              <a
                key={index}
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
              >
                {/* Article Image */}
                {article.imageUrl && (
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    <img
                      src={article.imageUrl}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  </div>
                )}

                <div className="p-4">
                  {/* Title */}
                  <h3 className="font-semibold text-slate-800 line-clamp-2 group-hover:text-blue-600 transition-colors mb-2">
                    {article.title}
                  </h3>

                  {/* AI Summary */}
                  {article.summary && (
                    <div className="mb-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="inline-block text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">
                          AI Tóm tắt
                        </span>
                        {article.fullContent && (
                          <span className="inline-block text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                            Readability
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 line-clamp-3">
                        {article.summary}
                      </p>
                    </div>
                  )}

                  {/* Description (fallback if no summary) */}
                  {!article.summary && article.description && (
                    <p className="text-sm text-slate-500 line-clamp-3 mb-3">
                      {article.description}
                    </p>
                  )}

                  {/* Date */}
                  {article.pubDate && (
                    <p className="text-xs text-slate-400">
                      {formatDate(article.pubDate)}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-slate-400">
          <p>
            Tin Tức Tổng Hợp &mdash; Dữ liệu từ RSS feeds, tóm tắt bằng AI
            (Groq + LLaMA)
          </p>
          <p className="mt-1">
            Kỹ thuật scraping: linkedom + @mozilla/readability (áp dụng từ OpenClaw)
          </p>
          <p className="mt-1">
            Next.js, Tailwind CSS, Groq API
          </p>
        </div>
      </footer>
    </div>
  );
}
