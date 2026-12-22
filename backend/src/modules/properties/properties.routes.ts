import { Router } from "express";
import {
  getNearbyAmenitiesHandler,
  saveNearbyAmenitiesHandler,
} from "./properties.controller";
import { requireAuth } from "../auth/auth.session";

const router = Router();

router.get("/nearby-amenities", getNearbyAmenitiesHandler);
router.post("/nearby-amenities", requireAuth, saveNearbyAmenitiesHandler);

export default router;
