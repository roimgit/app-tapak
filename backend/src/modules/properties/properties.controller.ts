import { Request, Response } from "express";
import { getNearbyAmenities, saveNearbyAmenities } from "./properties.service";
import { AuthenticatedRequest, isAdminRole } from "../auth/auth.session";
import { prisma } from "../../config/prisma";

const MIN_RADIUS_METERS = 100;
const MAX_RADIUS_METERS = 5000;
const DEFAULT_RADIUS_METERS = 1000;

function parseClampedRadius(rawRadius: unknown): number | null {
  if (rawRadius === undefined || rawRadius === null || rawRadius === "") {
    return DEFAULT_RADIUS_METERS;
  }
  const parsed = Number(rawRadius);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.min(MAX_RADIUS_METERS, Math.max(MIN_RADIUS_METERS, Math.round(parsed)));
}

export async function getNearbyAmenitiesHandler(req: Request, res: Response) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = parseClampedRadius(req.query.radius);
    const listingId = (req.query.listing_id || req.query.listingId) as string | undefined;

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({
        success: false,
        error: "Parameter koordinat 'lat' (-90..90) dan 'lng' (-180..180) wajib berupa angka valid.",
      });
    }

    if (radius === null) {
      return res.status(400).json({
        success: false,
        error: `Parameter 'radius' harus berupa angka positif (${MIN_RADIUS_METERS}–${MAX_RADIUS_METERS} meter).`,
      });
    }

    const result = await getNearbyAmenities({ lat, lng, radius, listingId });
    return res.json(result);
  } catch (error) {
    console.error("[getNearbyAmenitiesHandler] Error:", error);
    return res.status(500).json({
      success: false,
      error: "Gagal memproses data fasilitas sekitar properti.",
    });
  }
}

export async function saveNearbyAmenitiesHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const authUser = req.authUser;
    if (!authUser) {
      return res.status(401).json({
        success: false,
        error: "Autentikasi diperlukan.",
      });
    }

    const { listing_id, listingId, amenities } = req.body ?? {};
    const targetId = typeof listing_id === "string" ? listing_id : typeof listingId === "string" ? listingId : "";

    if (!targetId.trim() || !Array.isArray(amenities)) {
      return res.status(400).json({
        success: false,
        error: "Field 'listing_id' dan 'amenities' (array) wajib disertakan.",
      });
    }

    const listing = await prisma.listing.findUnique({
      where: { id: targetId },
      select: { id: true, owner_id: true, owner_email: true },
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: "Listing tidak ditemukan.",
      });
    }

    const isOwner =
      isAdminRole(authUser.role) ||
      (listing.owner_id !== null && listing.owner_id === authUser.id) ||
      (listing.owner_email !== null &&
        listing.owner_email.toLowerCase() === authUser.email.toLowerCase());

    if (!isOwner) {
      return res.status(403).json({
        success: false,
        error: "Anda tidak memiliki izin mengubah fasilitas sekitar listing ini.",
      });
    }

    const result = await saveNearbyAmenities(targetId, amenities);
    return res.json(result);
  } catch (error) {
    console.error("[saveNearbyAmenitiesHandler] Error:", error);
    return res.status(500).json({
      success: false,
      error: "Gagal menyimpan data fasilitas sekitar ke basis data.",
    });
  }
}
