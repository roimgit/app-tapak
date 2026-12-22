import { useState, useEffect } from "react";
import ArticlesClientView from "@/components/articles/ArticlesClientView";
import { ArticleItem, fetchArticles } from "@/lib/articles-data";

export default function ArticlesPage() {
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchArticles()
      .then((data) => {
        if (!cancelled) setArticles(data);
      })
      .catch(() => {
        if (!cancelled) setArticles([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-slate-500">
        Memuat artikel &amp; panduan properti...
      </div>
    );
  }

  return (
    <div className="py-6">
      <ArticlesClientView articles={articles} />
    </div>
  );
}
