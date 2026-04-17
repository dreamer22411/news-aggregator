import Groq from "groq-sdk";
import { Article } from "./rss-fetcher";

let groqClient: Groq | null = null;

function getGroqClient(): Groq {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not set");
    }
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

export async function summarizeArticles(
  articles: Article[]
): Promise<Article[]> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return articles;
  }

  const groq = getGroqClient();

  // Batch tối đa 10 bài để tóm tắt cùng lúc
  const batch = articles.slice(0, 10);
  const articleList = batch
    .map((a, i) => {
      // Ưu tiên fullContent (từ Readability) nếu có, fallback về description
      const content = a.fullContent || a.description || "Không có";
      return `[${i + 1}] Tiêu đề: ${a.title}\nNội dung: ${content}`;
    })
    .join("\n\n");

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "Bạn là trợ lý tóm tắt tin tức tiếng Việt. Hãy tóm tắt mỗi bài báo trong 1-2 câu ngắn gọn, súc tích bằng tiếng Việt. Trả về JSON array với format: [{\"index\": 1, \"summary\": \"...\"}]. Chỉ trả về JSON, không giải thích thêm.",
        },
        {
          role: "user",
          content: `Tóm tắt các bài báo sau:\n\n${articleList}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 2000,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return articles;

    const parsed = JSON.parse(content);
    const summaries: { index: number; summary: string }[] =
      parsed.summaries || parsed.data || parsed;

    const summaryArray = Array.isArray(summaries) ? summaries : [];

    return articles.map((article, i) => {
      const found = summaryArray.find((s) => s.index === i + 1);
      return {
        ...article,
        summary: found?.summary || article.description,
      };
    });
  } catch (error) {
    console.error("Summarization error:", error);
    return articles;
  }
}
