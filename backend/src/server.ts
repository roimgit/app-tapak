import path from "path";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

dotenv.config();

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
import uploadRouter from "./modules/upload/upload.routes";
import { prisma } from "./config/prisma";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((url) => url.trim())
  : ["http://localhost:5173", "http://localhost:3000", "https://tapak-three.vercel.app"];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

app.get("/health", async (_req: Request, res: Response) => {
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
});

function mountApiRoutes(prefix: string) {
  app.use(`${prefix}/listings`, listingsRouter);
  app.use(`${prefix}/auth`, authRouter);
  app.use(`${prefix}/properties`, propertiesRouter);
  app.use(`${prefix}/owner`, ownerRouter);
  app.use(`${prefix}/admin`, adminRouter);
  app.use(`${prefix}/packages`, packagesRouter);
  app.use(`${prefix}/ads`, adsRouter);
  app.use(`${prefix}/articles`, articlesRouter);
  app.use(`${prefix}/amenities`, amenitiesRouter);
  app.use(`${prefix}/payment`, paymentRouter);
  app.use(`${prefix}/upload`, uploadRouter);
}

mountApiRoutes("/api/v1");
mountApiRoutes("/api");

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Endpoint API tidak ditemukan.",
  });
});

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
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
});

const server = app.listen(PORT, () => {
  console.log(`🚀 [Tapak. Backend] Server aktif berjalan di http://localhost:${PORT}`);
  console.log(`📡 [Tapak. Backend] Mode: ${process.env.NODE_ENV || "development"}`);
});

async function gracefulShutdown(signal: string) {
  console.log(`\n[Tapak. Backend] Menerima sinyal ${signal}, menutup koneksi server...`);
  server.close(async () => {
    await prisma.$disconnect();
    console.log("[Tapak. Backend] Koneksi database ditutup. Server berhenti.");
    process.exit(0);
  });
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

export default app;
