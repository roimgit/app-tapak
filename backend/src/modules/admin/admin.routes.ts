import { Router } from "express";
import { requireAuth } from "../auth/auth.session";
import { requireAdmin } from "./admin.middleware";
import {
  createUserHandler,
  deleteUserHandler,
  getAdminStatsHandler,
  getModerationListingsHandler,
  getSettingsHandler,
  listUsersHandler,
  moderateListingHandler,
  resetSettingsHandler,
  updateSettingsHandler,
  updateUserHandler,
} from "./admin.controller";
import {
  createArticleHandler,
  deleteArticleHandler,
  listAdminArticlesHandler,
  updateArticleHandler,
} from "../articles/articles.controller";

const router = Router();

router.get("/settings", getSettingsHandler);
router.put("/settings", requireAuth, requireAdmin, updateSettingsHandler);
router.post("/settings", requireAuth, requireAdmin, updateSettingsHandler);
router.delete("/settings", requireAuth, requireAdmin, resetSettingsHandler);

router.get("/stats", requireAuth, requireAdmin, getAdminStatsHandler);

router.get("/users", requireAuth, requireAdmin, listUsersHandler);
router.post("/users", requireAuth, requireAdmin, createUserHandler);
router.patch("/users", requireAuth, requireAdmin, updateUserHandler);
router.delete("/users", requireAuth, requireAdmin, deleteUserHandler);

router.get("/listings/moderation", requireAuth, requireAdmin, getModerationListingsHandler);
router.patch("/listings/moderation", requireAuth, requireAdmin, moderateListingHandler);

router.get("/articles", requireAuth, requireAdmin, listAdminArticlesHandler);
router.post("/articles", requireAuth, requireAdmin, createArticleHandler);
router.put("/articles/:id", requireAuth, requireAdmin, updateArticleHandler);
router.delete("/articles/:id", requireAuth, requireAdmin, deleteArticleHandler);

export default router;
