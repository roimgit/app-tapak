export interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: "Panduan Sewa" | "Tips Finansial" | "Tren Properti" | "Legalitas & Biaya" | string;
  tags: string[];
  image: string;
  secondaryImage?: string;
  author: {
    name: string;
    avatar: string;
    role: string;
    bio: string;
  };
  publishedAt: string;
  readTime: string;
  isFeatured?: boolean;
}

export async function fetchArticles(options?: {
  featured?: boolean;
  category?: string;
  q?: string;
}): Promise<ArticleItem[]> {
  const params = new URLSearchParams();
  if (options?.featured) params.set("featured", "true");
  if (options?.category && options.category !== "Semua") params.set("category", options.category);
  if (options?.q) params.set("q", options.q);

  const query = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`/api/articles${query}`);
  if (!res.ok) return [];
  const json = await res.json();
  return json.success && Array.isArray(json.data) ? json.data : [];
}

export async function fetchArticleBySlug(slug: string): Promise<ArticleItem | null> {
  const res = await fetch(`/api/articles/${encodeURIComponent(slug)}`);
  if (!res.ok) return null;
  const json = await res.json();
  return json.success && json.data ? json.data : null;
}

export async function fetchFeaturedArticles(): Promise<ArticleItem[]> {
  const items = await fetchArticles({ featured: true });
  if (items.length > 0) return items.slice(0, 3);
  const all = await fetchArticles();
  return all.slice(0, 3);
}
