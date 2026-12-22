import path from "path";
import express, { Express, NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import listingsRouter from "./modules/listings/listings.routes";
import authRouter from "./modules/auth/auth.routes";
import propertiesRouter from "./modules/properties/properties.routes";
import ownerRouter from "./modules/owner/owner.routes";
import adminRouter from "./modules/admin/admin.routes";
import packagesRouter from "./modules/packages/packages.routes";
import adsRouter from "./modules/ads/ads.routes";
import articlesRouter from "./modules/articles/articles.routes";
import amenitiesRouter from "./modules/amenities/amenities.routes";
import paymentRouter from "./modules/payment/payment.routes";
import uploadRouter, { UPLOADS_ROOT } from "./modules/upload/upload.routes";
import { prisma } from "./config/prisma";

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://tapak-three.vercel.app",
];

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const hasExplicitFrontend = Boolean(
    process.env.FRONTEND_URL?.trim() || process.env.FRONTEND_APP_URL?.trim()
  );

  if (!hasExplicitFrontend || process.env.NODE_ENV !== "production") {
    DEFAULT_ALLOWED_ORIGINS.forEach((url) => origins.add(url));
  }

  const envSources = [
    process.env.FRONTEND_URL,
    process.env.FRONTEND_APP_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ];

  for (const source of envSources) {
    if (!source) continue;
    for (const entry of source.split(",")) {
      const normalized = normalizeOrigin(entry);
      if (normalized) origins.add(normalized);
    }
  }

  return origins;
}

function isAllowedCorsOrigin(
  origin: string | undefined,
  allowedOrigins: Set<string>
): boolean {
  if (!origin) return true;
  if (allowedOrigins.has(normalizeOrigin(origin))) return true;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

async function healthHandler(_req: Request, res: Response): Promise<void> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: "healthy",
      service: "tapak-backend-api",
      timestamp: new Date().toISOString(),
      database: "connected",
    });
  } catch {
    res.status(503).json({
      status: "degraded",
      service: "tapak-backend-api",
      timestamp: new Date().toISOString(),
      database: "disconnected",
    });
  }
}

function mountApiRoutes(appInstance: Express, prefix: string): void {
  appInstance.use(`${prefix}/listings`, listingsRouter);
  appInstance.use(`${prefix}/auth`, authRouter);
  appInstance.use(`${prefix}/properties`, propertiesRouter);
  appInstance.use(`${prefix}/owner`, ownerRouter);
  appInstance.use(`${prefix}/admin`, adminRouter);
  appInstance.use(`${prefix}/packages`, packagesRouter);
  appInstance.use(`${prefix}/ads`, adsRouter);
  appInstance.use(`${prefix}/articles`, articlesRouter);
  appInstance.use(`${prefix}/amenities`, amenitiesRouter);
  appInstance.use(`${prefix}/payment`, paymentRouter);
  appInstance.use(`${prefix}/upload`, uploadRouter);
}

function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error("[ServerError]", err);
  const statusCode =
    typeof err?.status === "number"
      ? err.status
      : typeof err?.statusCode === "number"
        ? err.statusCode
        : 500;
  const safeMessage =
    statusCode >= 500
      ? "Terjadi kesalahan internal pada server backend."
      : err?.message || "Permintaan tidak dapat diproses.";

  res.status(statusCode).json({
    success: false,
    error: safeMessage,
  });
}

const app = express();
const allowedOrigins = buildAllowedOrigins();

app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedCorsOrigin(origin, allowedOrigins)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use("/uploads", express.static(UPLOADS_ROOT));

app.get("/health", healthHandler);
app.get("/api/health", healthHandler);
app.get("/api/v1/health", healthHandler);

mountApiRoutes(app, "/api/v1");
mountApiRoutes(app, "/api");

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Endpoint API tidak ditemukan.",
  });
});

app.use(errorHandler);

export { app };
export default app;
