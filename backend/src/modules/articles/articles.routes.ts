import { Router } from "express";
import { getArticleBySlugHandler, getArticlesHandler } from "./articles.controller";

const router = Router();

router.get("/", getArticlesHandler);
router.get("/:slug", getArticleBySlugHandler);

export default router;
