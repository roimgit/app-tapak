import { Response, NextFunction } from "express";
import { AuthenticatedRequest, isAdminRole } from "../auth/auth.session";

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.authUser) {
    res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
    return;
  }
  if (!isAdminRole(req.authUser.role)) {
    res.status(403).json({
      success: false,
      error: "Akses ditolak. Hanya Administrator yang dapat mengakses fitur ini.",
    });
    return;
  }
  next();
}
