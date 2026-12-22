import { Request, Response, NextFunction } from "express";
import { getNearbyAmenities, saveNearbyAmenities } from "./properties.service";
import {
  createTestimonialService,
  getReviewPromoService,
  getTestimonialsService,
  incrementTestimonialHelpfulService,
  upsertReviewPromoService,
} from "./properties.reviews.service";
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

async function verifyListingOwnership(listingId: string, req: AuthenticatedRequest) {
  const authUser = req.authUser;
  if (!authUser) return { ok: false, status: 401, error: "Autentikasi diperlukan." };

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, owner_id: true, owner_email: true },
  });
  if (!listing) return { ok: false, status: 404, error: "Listing tidak ditemukan." };

  const isOwner =
    isAdminRole(authUser.role) ||
    (listing.owner_id !== null && listing.owner_id === authUser.id) ||
    (listing.owner_email !== null &&
      listing.owner_email.toLowerCase() === authUser.email.toLowerCase());

  if (!isOwner) {
    return {
      ok: false,
      status: 403,
      error: "Anda tidak memiliki izin mengubah properti ini.",
    };
  }
  return { ok: true, listing };
}

export async function getNearbyAmenitiesHandler(req: Request, res: Response) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = parseClampedRadius(req.query.radius);
    const listingId = (req.query.listing_id || req.query.listingId) as string | undefined;

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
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
    const { listing_id, listingId, amenities } = req.body ?? {};
    const targetId =
      typeof listing_id === "string"
        ? listing_id
        : typeof listingId === "string"
          ? listingId
          : "";

    if (!targetId.trim() || !Array.isArray(amenities)) {
      return res.status(400).json({
        success: false,
        error: "Field 'listing_id' dan 'amenities' (array) wajib disertakan.",
      });
    }

    const authCheck = await verifyListingOwnership(targetId, req);
    if (!authCheck.ok) {
      return res.status(authCheck.status!).json({ success: false, error: authCheck.error });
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

export async function getTestimonialsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getTestimonialsService(String(req.params.id));
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function createTestimonialHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { customer_name, comment } = req.body ?? {};
    if (!customer_name || !comment) {
      res.status(400).json({
        success: false,
        error: "Nama pelanggan dan isi ulasan wajib diisi.",
      });
      return;
    }
    const testimonial = await createTestimonialService(String(req.params.id), req.body);
    res.status(201).json({ success: true, testimonial });
  } catch (error) {
    next(error);
  }
}

export async function voteHelpfulTestimonialHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await incrementTestimonialHelpfulService(String(req.params.testimonialId));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getReviewPromoHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const promo = await getReviewPromoService(String(req.params.id));
    res.json({ success: true, promo });
  } catch (error) {
    next(error);
  }
}

export async function saveReviewPromoHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const targetId = String(req.params.id);
    const authCheck = await verifyListingOwnership(targetId, req);
    if (!authCheck.ok) {
      res.status(authCheck.status!).json({ success: false, error: authCheck.error });
      return;
    }
    const promo = await upsertReviewPromoService(targetId, req.body ?? {});
    res.json({ success: true, promo });
  } catch (error) {
    next(error);
  }
}
