import ArticlesClientView from "@/components/articles/ArticlesClientView";
import { getArticles } from "@/lib/articles-data";

export default function ArticlesPage() {
  const articles = getArticles();

  return (
    <div className="py-6">
      <ArticlesClientView articles={articles} />
    </div>
  );
}
