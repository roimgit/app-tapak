import { prisma } from "../../config/prisma";
import { DEFAULT_PACKAGE_PLANS } from "../../config/defaults";

function mapPlanToFrontend(plan: any) {
  return {
    id: plan.id,
    name: plan.name,
    standardPrice: plan.standard_price,
    standardPeriod: plan.standard_period,
    standardDays: plan.standard_days,
    discountPrice: plan.discount_price,
    discountPeriod: plan.discount_period,
    discountDays: plan.discount_days,
    quotaListing: plan.quota_listing,
    features: Array.isArray(plan.features) ? plan.features : [],
    recommended: Boolean(plan.recommended),
    includeAdSlot: Boolean(plan.include_ad_slot),
    adSlotType: plan.ad_slot_type ?? undefined,
    adDurationDays: plan.ad_duration_days ?? undefined,
    isActive: Boolean(plan.is_active),
  };
}

export async function getPackagesService() {
  const rows = await prisma.packagePlan.findMany({
    orderBy: { sort_order: "asc" },
    take: 20,
  });
  if (rows.length === 0) {
    return DEFAULT_PACKAGE_PLANS.map(mapPlanToFrontend);
  }
  return rows.map(mapPlanToFrontend);
}

export async function savePackagesService(packages: any[]) {
  for (let i = 0; i < packages.length; i++) {
    const pkg = packages[i];
    if (!pkg?.id || !pkg?.name) continue;
    await prisma.packagePlan.upsert({
      where: { id: String(pkg.id) },
      update: {
        name: String(pkg.name),
        standard_price: Number(pkg.standardPrice ?? pkg.standard_price ?? 0),
        standard_period: String(pkg.standardPeriod ?? pkg.standard_period ?? "/ 30 Hari"),
        standard_days: Number(pkg.standardDays ?? pkg.standard_days ?? 30),
        discount_price: Number(pkg.discountPrice ?? pkg.discount_price ?? 0),
        discount_period: String(pkg.discountPeriod ?? pkg.discount_period ?? "/ 90 Hari"),
        discount_days: Number(pkg.discountDays ?? pkg.discount_days ?? 90),
        quota_listing: Number(pkg.quotaListing ?? pkg.quota_listing ?? 1),
        features: Array.isArray(pkg.features) ? pkg.features.map(String) : [],
        recommended: Boolean(pkg.recommended),
        include_ad_slot: Boolean(pkg.includeAdSlot ?? pkg.include_ad_slot),
        ad_slot_type: pkg.adSlotType ?? pkg.ad_slot_type ?? null,
        ad_duration_days: pkg.adDurationDays ?? pkg.ad_duration_days ?? null,
        is_active: pkg.isActive !== false && pkg.is_active !== false,
        sort_order: i + 1,
      },
      create: {
        id: String(pkg.id),
        name: String(pkg.name),
        standard_price: Number(pkg.standardPrice ?? pkg.standard_price ?? 0),
        standard_period: String(pkg.standardPeriod ?? pkg.standard_period ?? "/ 30 Hari"),
        standard_days: Number(pkg.standardDays ?? pkg.standard_days ?? 30),
        discount_price: Number(pkg.discountPrice ?? pkg.discount_price ?? 0),
        discount_period: String(pkg.discountPeriod ?? pkg.discount_period ?? "/ 90 Hari"),
        discount_days: Number(pkg.discountDays ?? pkg.discount_days ?? 90),
        quota_listing: Number(pkg.quotaListing ?? pkg.quota_listing ?? 1),
        features: Array.isArray(pkg.features) ? pkg.features.map(String) : [],
        recommended: Boolean(pkg.recommended),
        include_ad_slot: Boolean(pkg.includeAdSlot ?? pkg.include_ad_slot),
        ad_slot_type: pkg.adSlotType ?? pkg.ad_slot_type ?? null,
        ad_duration_days: pkg.adDurationDays ?? pkg.ad_duration_days ?? null,
        is_active: pkg.isActive !== false && pkg.is_active !== false,
        sort_order: i + 1,
      },
    });
  }
  return getPackagesService();
}
