import { Request, Response, NextFunction, Router } from "express";
import { AuthenticatedRequest, requireAuth } from "../auth/auth.session";
import { requireAdmin } from "../admin/admin.middleware";
import {
  createAdBookingService,
  getAdSlotsService,
  listAdBookingsService,
  moderateAdBookingService,
  updateAdSlotsService,
} from "./ads.service";

async function getSlotsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getAdSlotsService();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function updateSlotsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { slots } = req.body ?? {};
    if (!Array.isArray(slots)) {
      res.status(400).json({ success: false, error: "Field 'slots' wajib berupa array." });
      return;
    }
    const data = await updateAdSlotsService(slots);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function listBookingsHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const ownerEmail = typeof req.query.ownerEmail === "string" ? req.query.ownerEmail : undefined;
    const result = await listAdBookingsService(req.authUser, ownerEmail);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function createBookingHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const body = req.body ?? {};
    if (!body.title || !body.imageUrl || !body.startDate || !body.endDate) {
      res.status(400).json({
        success: false,
        error: "Judul, gambar, dan periode tanggal iklan wajib diisi.",
      });
      return;
    }
    const data = await createAdBookingService(body, req.authUser);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function moderateBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id, action, rejectionNote } = req.body ?? {};
    if (typeof id !== "string" || (action !== "APPROVE" && action !== "REJECT")) {
      res.status(400).json({
        success: false,
        error: "Field 'id' dan 'action' (APPROVE/REJECT) wajib valid.",
      });
      return;
    }
    const data = await moderateAdBookingService({ id, action, rejectionNote });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

const router = Router();
router.get("/slots", getSlotsHandler);
router.put("/slots", requireAuth, requireAdmin, updateSlotsHandler);
router.post("/slots", requireAuth, requireAdmin, updateSlotsHandler);
router.get("/bookings", requireAuth, listBookingsHandler);
router.post("/bookings", requireAuth, createBookingHandler);
router.patch("/bookings", requireAuth, requireAdmin, moderateBookingHandler);

export default router;
