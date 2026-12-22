import { Request, Response, NextFunction, Router } from "express";
import { prisma } from "../../config/prisma";
import { DEFAULT_AMENITY_OPTIONS } from "../../config/defaults";
import { requireAuth } from "../auth/auth.session";

function mapAmenityOption(row: any) {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon_key,
    category: row.category,
    is_default: Boolean(row.is_default),
  };
}

async function listAmenitiesHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await prisma.amenityOption.findMany({
      where: { is_active: true },
      orderBy: [{ is_default: "desc" }, { created_at: "asc" }],
      take: 200,
    });
    const amenities =
      rows.length > 0 ? rows.map(mapAmenityOption) : DEFAULT_AMENITY_OPTIONS.map(mapAmenityOption);
    res.json({ success: true, amenities });
  } catch (error) {
    next(error);
  }
}

async function createAmenityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, icon, category } = req.body ?? {};
    const trimmedName = typeof name === "string" ? name.trim() : "";
    if (!trimmedName) {
      res.status(400).json({ success: false, error: "Nama fasilitas wajib diisi." });
      return;
    }

    const existing = await prisma.amenityOption.findFirst({
      where: { name: { equals: trimmedName, mode: "insensitive" } },
    });
    if (existing) {
      res.json({ success: true, amenity: mapAmenityOption(existing) });
      return;
    }

    const id =
      trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `amenity-${Date.now()}`;

    const created = await prisma.amenityOption.create({
      data: {
        id: `${id}-${Math.random().toString(36).slice(2, 5)}`,
        name: trimmedName,
        icon_key: typeof icon === "string" && icon.trim() ? icon.trim() : "Check",
        category: typeof category === "string" && category.trim() ? category.trim() : "CUSTOM",
        is_default: false,
        is_active: true,
      },
    });
    res.status(201).json({ success: true, amenity: mapAmenityOption(created) });
  } catch (error) {
    next(error);
  }
}

const router = Router();
router.get("/", listAmenitiesHandler);
router.post("/", requireAuth, createAmenityHandler);

export default router;
