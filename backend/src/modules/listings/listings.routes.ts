import { Router } from "express";
import {
  createListingHandler,
  getCategoryCountsHandler,
  getListingBySlugHandler,
  getListingsHandler,
} from "./listings.controller";
import { requireAuth } from "../auth/auth.session";

const router = Router();

router.get("/categories", getCategoryCountsHandler);
router.get("/", getListingsHandler);
router.get("/:slug", getListingBySlugHandler);
router.post("/", requireAuth, createListingHandler);

export default router;
