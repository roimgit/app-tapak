import { Request, Response, NextFunction } from "express";
import {
  createAdminUserService,
  deleteAdminUserService,
  getAdminStatsService,
  getModerationListingsService,
  getSiteSettingsService,
  listUsersService,
  moderateListingService,
  resetSiteSettingsService,
  updateAdminUserService,
  updateSiteSettingsService,
} from "./admin.service";

export async function getSettingsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const settings = await getSiteSettingsService();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
}

export async function updateSettingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body ?? {};
    const settings = await updateSiteSettingsService(body);
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
}

export async function resetSettingsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const settings = await resetSiteSettingsService();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
}

export async function getAdminStatsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const stats = await getAdminStatsService();
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
}

export async function listUsersHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const users = await listUsersService();
    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
}

export async function createUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, name, phone, role, is_verified } = req.body ?? {};
    if (typeof email !== "string" || !email.trim()) {
      res.status(400).json({ success: false, error: "Alamat email wajib diisi." });
      return;
    }
    const user = await createAdminUserService({ email, name, phone, role, is_verified });
    res.status(201).json({
      success: true,
      message: `Akun ${user.email} berhasil didaftarkan.`,
      user,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id, role, is_verified } = req.body ?? {};
    if (typeof id !== "string" || !id.trim()) {
      res.status(400).json({ success: false, error: "ID pengguna wajib disertakan." });
      return;
    }
    const user = await updateAdminUserService({ id, role, is_verified });
    res.json({
      success: true,
      message: `Data akun ${user.email} berhasil diperbarui.`,
      user,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.query.id || "");
    if (!id.trim()) {
      res.status(400).json({ success: false, error: "Parameter id pengguna wajib disertakan." });
      return;
    }
    const email = await deleteAdminUserService(id);
    res.json({ success: true, message: `Akun ${email} berhasil dihapus.` });
  } catch (error) {
    next(error);
  }
}

export async function getModerationListingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const result = await getModerationListingsService(status);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function moderateListingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id, action, rejection_reason } = req.body ?? {};
    if (typeof id !== "string" || (action !== "APPROVE" && action !== "REJECT")) {
      res.status(400).json({
        success: false,
        error: "Field 'id' dan 'action' (APPROVE/REJECT) wajib diisi dengan valid.",
      });
      return;
    }
    const data = await moderateListingService({ id, action, rejection_reason });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
