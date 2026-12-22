import { Response, NextFunction, Router } from "express";
import { AuthenticatedRequest, requireAuth } from "../auth/auth.session";
import {
  checkoutPaymentService,
  getPaymentStatusService,
  settlePaymentService,
} from "./payment.service";

async function checkoutHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const { planId = "multi", billingMode = "standard", paymentMethod = "QRIS" } = req.body ?? {};
    const data = await checkoutPaymentService(req.authUser, {
      planId: String(planId),
      billingMode: String(billingMode),
      paymentMethod: String(paymentMethod),
    });
    res.status(201).json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
}

async function getStatusHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const orderId = String(req.query.orderId || "");
    if (!orderId.trim()) {
      res.status(400).json({ success: false, error: "Parameter orderId wajib diisi." });
      return;
    }
    const data = await getPaymentStatusService(orderId, req.authUser);
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
}

async function settleHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const { orderId } = req.body ?? {};
    if (typeof orderId !== "string" || !orderId.trim()) {
      res.status(400).json({ success: false, error: "Field orderId wajib diisi." });
      return;
    }
    const data = await settlePaymentService(orderId.trim(), req.authUser);
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
}

const router = Router();
router.post("/checkout", requireAuth, checkoutHandler);
router.get("/status", requireAuth, getStatusHandler);
router.post("/status", requireAuth, settleHandler);

export default router;
