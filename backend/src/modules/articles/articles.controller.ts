import { Request, Response, NextFunction } from "express";
import {
  createArticleService,
  deleteArticleService,
  getArticleBySlugService,
  getPublishedArticlesService,
  listAdminArticlesService,
  updateArticleService,
} from "./articles.service";

export async function getArticlesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const featured = req.query.featured === "true";
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const query = typeof req.query.q === "string" ? req.query.q : undefined;
    const data = await getPublishedArticlesService({ featured, category, query });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getArticleBySlugHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const article = await getArticleBySlugService(String(req.params.slug));
    if (!article) {
      res.status(404).json({ success: false, error: "Artikel tidak ditemukan." });
      return;
    }
    res.json({ success: true, data: article });
  } catch (error) {
    next(error);
  }
}

export async function listAdminArticlesHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listAdminArticlesService();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createArticleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { title, excerpt, content } = req.body ?? {};
    if (!title || !excerpt || !content) {
      res.status(400).json({
        success: false,
        error: "Judul, ringkasan, dan isi artikel wajib diisi.",
      });
      return;
    }
    const created = await createArticleService(req.body);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
}

export async function updateArticleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await updateArticleService(String(req.params.id), req.body ?? {});
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function deleteArticleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await deleteArticleService(String(req.params.id));
    res.json({ success: true, message: "Artikel berhasil dihapus." });
  } catch (error) {
    next(error);
  }
}
