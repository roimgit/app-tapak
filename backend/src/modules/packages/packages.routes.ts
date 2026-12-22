import { Request, Response, NextFunction } from "express";
import { Router } from "express";
import { requireAuth } from "../auth/auth.session";
import { requireAdmin } from "../admin/admin.middleware";
import { getPackagesService, savePackagesService } from "./packages.service";

async function getPackagesHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getPackagesService();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function savePackagesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { packages } = req.body ?? {};
    if (!Array.isArray(packages)) {
      res.status(400).json({ success: false, error: "Field 'packages' wajib berupa array." });
      return;
    }
    const data = await savePackagesService(packages);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

const router = Router();
router.get("/", getPackagesHandler);
router.put("/", requireAuth, requireAdmin, savePackagesHandler);
router.post("/", requireAuth, requireAdmin, savePackagesHandler);

export default router;
