import { Router } from "express";
import {
  createListingHandler,
  deleteListingHandler,
  getCategoryCountsHandler,
  getListingBySlugHandler,
  getListingsHandler,
  patchListingHandler,
  recordListingLeadHandler,
  recordListingViewHandler,
  updateListingHandler,
} from "./listings.controller";
import { requireAuth } from "../auth/auth.session";

const router = Router();

router.get("/categories", getCategoryCountsHandler);
router.get("/", getListingsHandler);
router.get("/:slug", getListingBySlugHandler);
router.post("/", requireAuth, createListingHandler);
router.put("/:id", requireAuth, updateListingHandler);
router.patch("/:id", requireAuth, patchListingHandler);
router.delete("/:id", requireAuth, deleteListingHandler);
router.post("/:id/view", recordListingViewHandler);
router.post("/:id/lead", recordListingLeadHandler);

export default router;
