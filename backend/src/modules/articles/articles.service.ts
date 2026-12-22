import { prisma } from "../../config/prisma";

function formatArticleDate(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function mapArticleRecord(row: any) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags : [],
    image: row.image,
    secondaryImage: row.secondary_image ?? undefined,
    author: {
      name: row.author_name,
      avatar: row.author_avatar,
      role: row.author_role,
      bio: row.author_bio,
    },
    publishedAt: formatArticleDate(new Date(row.published_at)),
    readTime: row.read_time,
    isFeatured: row.is_featured,
    isPublished: row.is_published,
  };
}

export async function getPublishedArticlesService(options?: {
  featured?: boolean;
  category?: string;
  query?: string;
}) {
  const rows = await prisma.article.findMany({
    where: {
      is_published: true,
      ...(options?.featured ? { is_featured: true } : {}),
      ...(options?.category && options.category !== "Semua"
        ? { category: options.category }
        : {}),
      ...(options?.query
        ? {
            OR: [
              { title: { contains: options.query, mode: "insensitive" } },
              { excerpt: { contains: options.query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { published_at: "desc" },
    take: 50,
  });
  return rows.map(mapArticleRecord);
}

export async function getArticleBySlugService(slug: string) {
  const row = await prisma.article.findFirst({
    where: { slug, is_published: true },
  });
  return row ? mapArticleRecord(row) : null;
}

export async function listAdminArticlesService() {
  const rows = await prisma.article.findMany({
    orderBy: { published_at: "desc" },
    take: 100,
  });
  return rows.map(mapArticleRecord);
}

function buildArticleSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return `${base || "artikel"}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function createArticleService(data: any) {
  const slug = data.slug?.trim() || buildArticleSlug(String(data.title));
  const row = await prisma.article.create({
    data: {
      slug,
      title: String(data.title).trim(),
      excerpt: String(data.excerpt || "").trim(),
      content: String(data.content || "").trim(),
      category: String(data.category || "Panduan Sewa"),
      tags: Array.isArray(data.tags) ? data.tags : [],
      image:
        String(data.image || "").trim() ||
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80",
      secondary_image: data.secondaryImage || data.secondary_image || null,
      author_name: String(data.author?.name || data.author_name || "Tim Editorial Tapak."),
      author_avatar:
        String(data.author?.avatar || data.author_avatar || "").trim() ||
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
      author_role: String(data.author?.role || data.author_role || "Property Analyst"),
      author_bio: String(
        data.author?.bio ||
          data.author_bio ||
          "Tim editorial dan analis pasar properti terverifikasi Tapak."
      ),
      read_time: String(data.readTime || data.read_time || "5 menit baca"),
      is_featured: Boolean(data.isFeatured ?? data.is_featured),
      is_published: data.isPublished !== false && data.is_published !== false,
    },
  });
  return mapArticleRecord(row);
}

export async function updateArticleService(id: string, data: any) {
  const row = await prisma.article.update({
    where: { id },
    data: {
      ...(data.title && { title: String(data.title).trim() }),
      ...(data.excerpt !== undefined && { excerpt: String(data.excerpt) }),
      ...(data.content !== undefined && { content: String(data.content) }),
      ...(data.category && { category: String(data.category) }),
      ...(Array.isArray(data.tags) && { tags: data.tags }),
      ...(data.image && { image: String(data.image) }),
      ...(data.readTime && { read_time: String(data.readTime) }),
      ...(data.isFeatured !== undefined && { is_featured: Boolean(data.isFeatured) }),
      ...(data.isPublished !== undefined && { is_published: Boolean(data.isPublished) }),
    },
  });
  return mapArticleRecord(row);
}

export async function deleteArticleService(id: string) {
  await prisma.article.delete({ where: { id } });
}
