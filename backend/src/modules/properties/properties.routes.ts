import { Router } from "express";
import {
  createTestimonialHandler,
  getNearbyAmenitiesHandler,
  getReviewPromoHandler,
  getTestimonialsHandler,
  saveNearbyAmenitiesHandler,
  saveReviewPromoHandler,
  voteHelpfulTestimonialHandler,
} from "./properties.controller";
import { requireAuth } from "../auth/auth.session";

const router = Router();

router.get("/nearby-amenities", getNearbyAmenitiesHandler);
router.post("/nearby-amenities", requireAuth, saveNearbyAmenitiesHandler);

router.get("/:id/testimonials", getTestimonialsHandler);
router.post("/:id/testimonials", createTestimonialHandler);
router.post("/:id/testimonials/:testimonialId/helpful", voteHelpfulTestimonialHandler);

router.get("/:id/review-promo", getReviewPromoHandler);
router.put("/:id/review-promo", requireAuth, saveReviewPromoHandler);
router.post("/:id/review-promo", requireAuth, saveReviewPromoHandler);

export default router;
