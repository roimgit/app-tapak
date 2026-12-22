import { Request, Response, NextFunction } from "express";
import {
  createListingService,
  getCategoryCountsService,
  getListingBySlugService,
  getListingsService,
} from "./listings.service";
import { BoundsFilter, ListingFilters } from "../../types";
import { VerificationTier, TransactionType } from "@prisma/client";
import { AuthenticatedRequest, isAdminRole } from "../auth/auth.session";

function parseFiniteNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

function parseBounds(query: Request["query"]): BoundsFilter | undefined {
  const minLat = parseFiniteNumber(query.minLat);
  const minLng = parseFiniteNumber(query.minLng);
  const maxLat = parseFiniteNumber(query.maxLat);
  const maxLng = parseFiniteNumber(query.maxLng);

  if (
    minLat === undefined ||
    minLng === undefined ||
    maxLat === undefined ||
    maxLng === undefined
  ) {
    return undefined;
  }

  if (
    minLat < -90 ||
    maxLat > 90 ||
    minLng < -180 ||
    maxLng > 180 ||
    minLat > maxLat ||
    minLng > maxLng
  ) {
    return undefined;
  }

  return { minLat, minLng, maxLat, maxLng };
}

export async function getListingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawQuery = (req.query.q ?? req.query.query) as string | undefined;
    const rawType = (req.query.type ?? req.query.property_type) as string | undefined;
    const rawTier = (req.query.tier ?? req.query.verification_tier) as string | undefined;
    const rawCity = req.query.city as string | undefined;
    const rawTxType = req.query.transaction_type as string | undefined;

    const minPrice = parseFiniteNumber(req.query.min_price);
    const maxPrice = parseFiniteNumber(req.query.max_price);
    const bedrooms = parseFiniteNumber(req.query.bedrooms);

    if (
      (req.query.min_price !== undefined && minPrice === undefined) ||
      (req.query.max_price !== undefined && maxPrice === undefined) ||
      (req.query.bedrooms !== undefined && bedrooms === undefined)
    ) {
      res.status(400).json({
        success: false,
        error: "Parameter numerik min_price, max_price, atau bedrooms tidak valid.",
      });
      return;
    }

    const bounds = parseBounds(req.query);

    const validTiers = new Set<string>(Object.values(VerificationTier));
    const validTxTypes = new Set<string>(Object.values(TransactionType));

    const filters: ListingFilters = {
      query: rawQuery?.trim() || undefined,
      property_type: rawType?.trim() || undefined,
      city: rawCity?.trim() || undefined,
      verification_tier:
        rawTier && validTiers.has(rawTier) ? (rawTier as VerificationTier) : undefined,
      transaction_type:
        rawTxType && validTxTypes.has(rawTxType) ? (rawTxType as TransactionType) : undefined,
      max_price: maxPrice,
      min_price: minPrice,
      bedrooms: bedrooms !== undefined ? Math.max(0, Math.floor(bedrooms)) : undefined,
    };

    const listings = await getListingsService(filters, bounds);
    res.json({
      success: true,
      count: listings.length,
      data: listings,
    });
  } catch (error) {
    next(error);
  }
}

export async function getListingBySlugHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const slug = String(req.params.slug);
    const listing = await getListingBySlugService(slug);

    if (!listing) {
      res.status(404).json({ success: false, error: "Listing tidak ditemukan." });
      return;
    }

    res.json({ success: true, data: listing });
  } catch (error) {
    next(error);
  }
}

export async function createListingHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = req.authUser;
    if (!authUser) {
      res.status(401).json({ success: false, error: "Autentikasi diperlukan." });
      return;
    }

    const body = req.body ?? {};
    const { title, price, property_type, address, district, city, latitude, longitude } = body;

    const numPrice = parseFiniteNumber(price);
    const numLat = parseFiniteNumber(latitude);
    const numLng = parseFiniteNumber(longitude);

    if (
      !title ||
      numPrice === undefined ||
      numPrice < 0 ||
      !property_type ||
      !address ||
      !district ||
      !city ||
      numLat === undefined ||
      numLng === undefined
    ) {
      res.status(400).json({
        success: false,
        error: "Mohon lengkapi seluruh field wajib dengan format yang benar.",
      });
      return;
    }

    if (numLat < -90 || numLat > 90 || numLng < -180 || numLng > 180) {
      res.status(400).json({
        success: false,
        error: "Koordinat latitude atau longitude tidak valid.",
      });
      return;
    }

    const payload = {
      ...body,
      owner_id: isAdminRole(authUser.role) && body.owner_id ? body.owner_id : authUser.id,
      owner_email:
        isAdminRole(authUser.role) && body.owner_email ? body.owner_email : authUser.email,
    };

    const created = await createListingService(payload);
    res.status(201).json({
      success: true,
      message: "Listing berhasil didaftarkan dan menunggu kurasi!",
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCategoryCountsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const counts = await getCategoryCountsService();
    res.json({ success: true, data: counts });
  } catch (error) {
    next(error);
  }
}
