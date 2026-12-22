import { Router } from "express";
import { requireAuth } from "../auth/auth.session";
import {
  createOwnerVisitHandler,
  getOwnerDashboardHandler,
  getOwnerLeadsHandler,
  getOwnerProfileHandler,
  getOwnerPropertyCountHandler,
  updateOwnerLeadStatusHandler,
  updateOwnerPasswordHandler,
  updateOwnerProfileHandler,
} from "./owner.controller";

const router = Router();

router.get("/dashboard", requireAuth, getOwnerDashboardHandler);
router.get("/property-count", requireAuth, getOwnerPropertyCountHandler);

router.get("/leads", requireAuth, getOwnerLeadsHandler);
router.patch("/leads/:id/status", requireAuth, updateOwnerLeadStatusHandler);
router.post("/visits", requireAuth, createOwnerVisitHandler);

router.get("/profile", requireAuth, getOwnerProfileHandler);
router.patch("/profile", requireAuth, updateOwnerProfileHandler);
router.patch("/profile/password", requireAuth, updateOwnerPasswordHandler);

export default router;
