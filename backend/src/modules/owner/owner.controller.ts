import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../auth/auth.session";
import { getOwnerCountsService, getOwnerDashboardService } from "./owner.service";

export async function getOwnerDashboardHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const data = await getOwnerDashboardService(req.authUser);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getOwnerPropertyCountHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const counts = await getOwnerCountsService(req.authUser);
    res.json({
      success: true,
      count: counts.propertyCount,
      unreadLeadsCount: counts.unreadLeadsCount,
      visitScheduleCount: counts.visitScheduleCount,
    });
  } catch (error) {
    next(error);
  }
}
