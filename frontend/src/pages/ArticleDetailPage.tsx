import { useParams, Link } from "react-router-dom";
import { ArrowLeft, FileQuestion } from "lucide-react";
import ArticleDetailView from "@/components/articles/ArticleDetailView";
import { getArticleBySlug, getArticles } from "@/lib/articles-data";

export default function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? getArticleBySlug(slug) : null;

  if (!article) {
    return (
      <div className="min-h-[500px] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[20px] border border-slate-200 p-8 text-center shadow-xs">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#3D77EE] flex items-center justify-center mx-auto mb-4">
            <FileQuestion className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-[#111827] mb-1">
            Artikel Tidak Ditemukan
          </h2>
          <p className="text-xs text-[#687280] leading-relaxed mb-6">
            Artikel yang Anda cari tidak tersedia atau tautan mungkin telah kedaluwarsa.
          </p>
          <Link
            to="/artikel"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#3D77EE] text-white text-xs font-bold hover:bg-[#2B55AB] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Artikel</span>
          </Link>
        </div>
      </div>
    );
  }

  const allArticles = getArticles();
  const relatedArticles = allArticles.filter((a) => a.id !== article.id).slice(0, 3);
  const recommendations = allArticles.filter((a) => a.id !== article.id).slice(0, 6);

  return (
    <ArticleDetailView
      article={article}
      relatedArticles={relatedArticles}
      recommendations={recommendations}
    />
  );
}
