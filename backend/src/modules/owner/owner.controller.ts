import { Response, NextFunction } from "express";
import { AuthenticatedRequest, setSessionCookie } from "../auth/auth.session";
import { getOwnerCountsService, getOwnerDashboardService } from "./owner.service";
import {
  createOwnerVisitService,
  getOwnerLeadsService,
  updateOwnerLeadStatusService,
} from "./owner.leads.service";
import {
  getOwnerProfileService,
  updateOwnerPasswordService,
  updateOwnerProfileService,
} from "./owner.profile.service";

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

export async function getOwnerLeadsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const data = await getOwnerLeadsService(req.authUser, {
      type: typeof req.query.type === "string" ? req.query.type : undefined,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      q: typeof req.query.q === "string" ? req.query.q : undefined,
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerLeadStatusHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const { status, visit_date } = req.body ?? {};
    if (typeof status !== "string") {
      res.status(400).json({ success: false, error: "Field 'status' wajib diisi." });
      return;
    }
    const result = await updateOwnerLeadStatusService(req.authUser, String(req.params.id), {
      status,
      visit_date,
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function createOwnerVisitHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const { listing_id, sender_name, sender_phone, visit_date, message } = req.body ?? {};
    if (
      typeof listing_id !== "string" ||
      !listing_id.trim() ||
      typeof sender_name !== "string" ||
      !sender_name.trim() ||
      typeof visit_date !== "string" ||
      !visit_date.trim()
    ) {
      res.status(400).json({
        success: false,
        error: "Properti, nama pengunjung, dan jadwal kunjungan wajib diisi.",
      });
      return;
    }
    const result = await createOwnerVisitService(req.authUser, {
      listing_id,
      sender_name,
      sender_phone: typeof sender_phone === "string" ? sender_phone : undefined,
      visit_date,
      message: typeof message === "string" ? message : undefined,
    });
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getOwnerProfileHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const data = await getOwnerProfileService(req.authUser);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerProfileHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const { name, phone, preferredLanguage } = req.body ?? {};
    if (typeof name !== "string" || !name.trim()) {
      res.status(400).json({ success: false, error: "Nama lengkap wajib diisi." });
      return;
    }
    const result = await updateOwnerProfileService(req.authUser, {
      name,
      phone: typeof phone === "string" ? phone : "",
      ...(preferredLanguage !== undefined ? { preferredLanguage } : {}),
    });
    setSessionCookie(res, result.sessionUser);
    res.json({ success: true, data: result.profile });
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerPasswordHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof newPassword !== "string") {
      res.status(400).json({ success: false, error: "Kata sandi baru wajib diisi." });
      return;
    }
    const data = await updateOwnerPasswordService(req.authUser, {
      currentPassword: typeof currentPassword === "string" ? currentPassword : undefined,
      newPassword,
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
