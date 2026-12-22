import { Router } from "express";
import { requireAuth } from "../auth/auth.session";
import {
  getOwnerDashboardHandler,
  getOwnerPropertyCountHandler,
} from "./owner.controller";

const router = Router();

router.get("/dashboard", requireAuth, getOwnerDashboardHandler);
router.get("/property-count", requireAuth, getOwnerPropertyCountHandler);

export default router;
